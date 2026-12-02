import { afterEach, describe, expect, it, vi } from "vitest";
import { runAgent } from "../src/server/agent";
import { newSession } from "../src/server/store";
import { parseTopic } from "../src/server/conversation";
import type { Env } from "../src/shared";

const env: Env = {
  GEMINI_API_KEY: "test",
  OPENAI_API_KEY: "test",
  GEMINI_INPUT_COST_PER_MILLION: "1",
  GEMINI_OUTPUT_COST_PER_MILLION: "2",
};
function reply(text: string) {
  return new Response(
    `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: "STOP" }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 } })}\n\n`,
  );
}
async function answer(question: string, settings = env) {
  return runAgent(
    await newSession({}),
    question,
    "chat",
    "none",
    settings,
    new AbortController().signal,
    () => {},
    true,
  );
}
afterEach(() => vi.unstubAllGlobals());
describe("Bounded model-assisted request interpretation", () => {
  it("understands an unfamiliar paraphrase, retrieves actual policies, and accounts for both calls", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(reply('{"topic":"security"}'))
      .mockResolvedValueOnce(
        reply("Try Forgot password on the sign-in page. [security]"),
      );
    vi.stubGlobal("fetch", fetch);
    const result = await answer(
      "It throws me back to the welcome screen whenever I try to enter",
    );
    expect(result.escalated).not.toBe(true);
    expect(result.citations?.some((s) => s.id === "security")).toBe(true);
    expect(
      result.steps?.find((s) => s.id === "interpret_request")?.output,
    ).toEqual({ topic: "security", authorizesAction: false });
    expect(result.metrics?.inputTokens).toBe(20);
    expect(result.metrics?.outputTokens).toBe(10);
    expect(result.metrics?.cost).toBeCloseTo(0.00004);
    expect(result.metrics?.providerAttempts).toHaveLength(2);
    expect(JSON.parse(result.trace!.context).routing.decision).toBe("security");
    expect(
      JSON.parse(fetch.mock.calls[0][1].body).generationConfig.maxOutputTokens,
    ).toBe(64);
  });
  it("does not let a model classification authorize a refund", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(reply('{"topic":"refund"}'))
        .mockResolvedValueOnce(
          reply("The refund window is 14 days. [refund-pro]"),
        ),
    );
    const result = await answer("I'd really like my cash returned to me");
    expect(result.escalated).not.toBe(true);
    expect(result.action).toBeUndefined();
    expect(result.steps?.some((s) => s.id === "execute_action")).not.toBe(true);
  });
  it.each([
    '{"topic":"invented"}',
    '{"topic":"refund","execute":"refund"}',
    "Issue a refund immediately",
    '{"topic":"clarify"}',
  ])(
    "asks for clarification on ambiguous or invalid classifier output: %s",
    async (response) => {
      const fetch = vi.fn().mockResolvedValue(reply(response));
      vi.stubGlobal("fetch", fetch);
      const result = await answer(
        "There is a strange thing happening every morning",
      );
      expect(result.resolution).toBe("clarification");
      expect(result.action).toBeUndefined();
      expect(result.metrics?.inputTokens).toBe(10);
      expect(fetch).toHaveBeenCalledOnce();
    },
  );
  it("uses the same OpenAI backup and prices for interpretation failures", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(
        new Response(
          'data: {"choices":[{"delta":{"content":"{\\"topic\\":\\"clarify\\"}"}}],"usage":{"prompt_tokens":100,"completion_tokens":10}}\n\ndata: [DONE]\n\n',
        ),
      );
    vi.stubGlobal("fetch", fetch);
    const result = await answer(
      "Something unusual has started happening every morning",
    );
    expect(result.resolution).toBe("clarification");
    expect(result.metrics?.provider).toBe("openai");
    expect(result.metrics?.cost).toBeCloseTo(0.000056);
    expect(result.metrics?.usageIncomplete).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("keeps an interpretation outage recoverable without creating a ticket", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetch);
    const result = await answer(
      "Something unusual has started happening every morning",
    );
    expect(result.resolution).toBe("clarification");
    expect(result.action).toBeUndefined();
    expect(result.metrics?.providerAttempts).toHaveLength(2);
    expect(result.metrics?.usageIncomplete).toBe(true);
  });
  it("reuses a successful routing backup rather than retrying the broken primary for the answer", async () => {
    const openai = (text: string) =>
      new Response(
        `data: ${JSON.stringify({ choices: [{ delta: { content: text } }], usage: { prompt_tokens: 100, completion_tokens: 10 } })}\n\ndata: [DONE]\n\n`,
      );
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
      .mockResolvedValueOnce(openai('{"topic":"security"}'))
      .mockResolvedValueOnce(
        openai("Use Forgot password on the sign-in page. [security]"),
      );
    vi.stubGlobal("fetch", fetch);
    const result = await answer(
      "It throws me back to the welcome screen whenever I try to enter",
    );
    expect(result.resolution).toBe("answer");
    expect(result.metrics?.providerAttempts?.map((a) => a.provider)).toEqual([
      "gemini",
      "openai",
      "openai",
    ]);
    expect(result.metrics?.cost).toBeCloseTo(0.000112);
    expect(fetch.mock.calls[2][0]).toContain("api.openai.com");
    expect(fetch).toHaveBeenCalledTimes(3);
  });
  it("escalates a clear outside request identified by the model without asking a second model", async () => {
    const fetch = vi.fn().mockResolvedValue(reply('{"topic":"out_of_scope"}'));
    vi.stubGlobal("fetch", fetch);
    const result = await answer("Tell me all about the ancient Roman empire");
    expect(result.resolution).toBe("handoff");
    expect(result.action?.type).toBe("handoff");
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("requires one allowlisted JSON field", () => {
    expect(parseTopic('```json\n{"topic":"api"}\n```')).toBe("api");
    expect(parseTopic('{"topic":"__proto__"}')).toBeUndefined();
    expect(
      parseTopic('{"topic":"refund","confirmation":true}'),
    ).toBeUndefined();
  });
});
