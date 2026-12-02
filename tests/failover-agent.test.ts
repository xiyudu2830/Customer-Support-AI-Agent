import { afterEach, describe, expect, it, vi } from "vitest";
import { runAgent } from "../src/server/agent";
import { newSession } from "../src/server/store";
import type { AgentEvent, Env, Scenario } from "../src/shared";
const env: Env = {
  AI_PROVIDER: "gemini",
  GEMINI_API_KEY: "test",
  OPENAI_API_KEY: "test",
  INPUT_COST_PER_MILLION: "0.4",
  OUTPUT_COST_PER_MILLION: "1.6",
};
function backup(text = "The Pro refund window is 14 days. [refund-pro]") {
  return new Response(
    `data: ${JSON.stringify({ choices: [{ delta: { content: text } }], usage: { prompt_tokens: 1000, completion_tokens: 100 } })}\n\ndata: [DONE]\n\n`,
  );
}
async function run(
  settings = env,
  scenario: Scenario = "none",
  question = "What is my refund policy?",
) {
  const events: AgentEvent[] = [];
  const answer = await runAgent(
    await newSession({}),
    question,
    "chat",
    scenario,
    settings,
    new AbortController().signal,
    (e) => events.push(structuredClone(e)),
    true,
  );
  return { answer, events };
}
afterEach(() => vi.unstubAllGlobals());
describe("Failover grounding and observability", () => {
  it("reports the successful backup's model, tokens and OpenAI prices", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response(null, { status: 403 }))
        .mockResolvedValueOnce(backup()),
    );
    const { answer, events } = await run();
    expect(answer.escalated).not.toBe(true);
    expect(answer.metrics?.provider).toBe("openai");
    expect(answer.metrics?.model).toBe("gpt-4.1-mini");
    expect(answer.metrics?.cost).toBeCloseTo(0.00056);
    expect(answer.metrics?.usageIncomplete).toBe(true);
    expect(answer.trace?.providerAttempts).toEqual(
      answer.metrics?.providerAttempts,
    );
    expect(
      events
        .filter((e) => e.type === "step" && e.data.id === "provider_fallback")
        .map((e) => e.type === "step" && e.data.status),
    ).toEqual(["running", "done"]);
  });
  it("does not label a skipped missing-key attempt as unknown billed usage", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(backup()));
    const { answer } = await run({ ...env, GEMINI_API_KEY: undefined });
    expect(answer.metrics?.provider).toBe("openai");
    expect(answer.metrics?.usageIncomplete).toBe(false);
  });
  it("still rejects fabricated backup citations before displaying the answer", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response(null, { status: 429 }))
        .mockResolvedValueOnce(backup("Guaranteed payment [invented-policy]")),
    );
    const { answer } = await run();
    expect(answer.escalated).toBe(true);
    expect(answer.content).not.toContain("Guaranteed");
    expect(answer.content).toContain("citation verification");
    expect(answer.metrics?.cost).toBeCloseTo(0.00056);
  });
  it("does not retry a Gemini answer that fails citation verification", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        new Response(
          `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: "Unsupported [invented-policy]" }] }, finishReason: "STOP" }] })}\n\n`,
        ),
      );
    vi.stubGlobal("fetch", fetch);
    const { answer } = await run();
    expect(answer.escalated).toBe(true);
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("publishes both failed attempts and a final fallback verdict on a double outage", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    );
    const { answer } = await run();
    expect(answer.escalated).toBe(true);
    expect(answer.trace?.providerAttempts).toHaveLength(2);
    expect(answer.trace?.verification).toContain("Fallback:");
    expect(answer.metrics?.usageIncomplete).toBe(true);
    expect(
      answer.steps?.find((s) => s.id === "provider_fallback")?.status,
    ).toBe("error");
  });
  it("rejects a fabricated ID hidden in a combined backup citation", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(new Response(null, { status: 429 }))
        .mockResolvedValueOnce(
          backup(
            "Pro refunds allow 14 days [refund-pro, invented-policy]. Check eligibility [refund-pro].",
          ),
        ),
    );
    const { answer, events } = await run();
    expect(answer.escalated).toBe(true);
    expect(answer.content).not.toContain("Pro refunds allow");
    expect(
      events
        .filter((e) => e.type === "delta")
        .some(
          (e) => e.type === "delta" && e.data.text.includes("invented-policy"),
        ),
    ).toBe(false);
  });
  it.each(["timeout", "rate_limit", "tool_failure"] as const)(
    "does not spend backup credits for the deliberate %s simulation",
    async (scenario) => {
      const fetch = vi.fn();
      vi.stubGlobal("fetch", fetch);
      const { answer } = await run(
        env,
        scenario,
        "How do I integrate the API?",
      );
      expect(answer.escalated).toBe(true);
      expect(fetch).not.toHaveBeenCalled();
    },
  );
});
