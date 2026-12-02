import { afterEach, describe, expect, it, vi } from "vitest";
import { generate } from "../src/server/model";
import { runAgent } from "../src/server/agent";
import { newSession } from "../src/server/store";
function stream(parts: unknown[]) {
  return new Response(
    parts.map((p) => `data: ${JSON.stringify(p)}\n\n`).join("") +
      "data: [DONE]\n\n",
    { headers: { "Content-Type": "text/event-stream" } },
  );
}
afterEach(() => vi.unstubAllGlobals());
describe("Live provider adapter", () => {
  it("cancels an upstream stream immediately when a provider frame is rejected", async () => {
    const cancel = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(
                new TextEncoder().encode(
                  'data: {"error":{"message":"rejected"}}\n\n',
                ),
              );
            },
            cancel,
          }),
        ),
      ),
    );
    await expect(
      generate(
        { OPENAI_API_KEY: "test" },
        "Question",
        [],
        new AbortController().signal,
        () => {},
      ),
    ).rejects.toThrow("Model stream failed");
    expect(cancel).toHaveBeenCalledOnce();
  });
  it("fails closed when the provider connection ends without completion", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            'data: {"choices":[{"delta":{"content":"A partial policy answer [refund-pro]"}}]}\n\n',
          ),
        ),
    );
    await expect(
      generate(
        { OPENAI_API_KEY: "test-key" },
        "Question",
        [],
        new AbortController().signal,
        () => {},
      ),
    ).rejects.toThrow("before completion");
  });
  it("rejects token-limit truncation even with a completion marker", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        stream([
          {
            choices: [
              {
                delta: { content: "Partial answer" },
                finish_reason: "length",
              },
            ],
          },
        ]),
      ),
    );
    await expect(
      generate(
        { OPENAI_API_KEY: "test-key" },
        "Question",
        [],
        new AbortController().signal,
        () => {},
      ),
    ).rejects.toThrow("before completion");
  });
  it("preserves zero provider usage and parses a final line without a newline", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            'data: {"choices":[{"delta":{"content":"Hello"}}],"usage":{"prompt_tokens":0,"completion_tokens":0}}\r\n\r\ndata:[DONE]',
          ),
        ),
    );
    const answer = await generate(
      { OPENAI_API_KEY: "test-key" },
      "Question",
      [],
      new AbortController().signal,
      () => {},
    );
    expect(answer.inputTokens).toBe(0);
    expect(answer.outputTokens).toBe(0);
    expect(answer.estimated).toBe(false);
  });
  it("returns committed action receipts without requiring policy citations or a model call", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const session = await newSession({});
    session.actions.push({
      id: "SIM-PRO-REFUND",
      type: "refund",
      status: "completed",
      detail: "Demo refund approved",
    });
    const answer = await runAgent(
      session,
      "What is the status of that refund?",
      "voice",
      "none",
      { OPENAI_API_KEY: "test-key" },
      new AbortController().signal,
      () => {},
      true,
    );
    expect(answer.content).toContain("SIM-PRO-REFUND");
    expect(answer.escalated).not.toBe(true);
    expect(fetch).not.toHaveBeenCalled();
    expect(answer.metrics?.cost).toBe(0);
  });
  it("confirms simulated actions directly without spending model tokens", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const answer = await runAgent(
      await newSession({}),
      "Please issue my refund",
      "chat",
      "none",
      { OPENAI_API_KEY: "test-key" },
      new AbortController().signal,
      () => {},
      true,
    );
    expect(answer.action?.status).toBe("completed");
    expect(fetch).not.toHaveBeenCalled();
    expect(answer.metrics?.model).toBe("Tool result · no LLM");
  });
  it("reads streamed deltas and measured provider token usage", async () => {
    const mock = vi.fn().mockResolvedValue(
      stream([
        {
          choices: [{ delta: { content: "A grounded answer [refund-pro]." } }],
        },
        { choices: [], usage: { prompt_tokens: 123, completion_tokens: 12 } },
      ]),
    );
    vi.stubGlobal("fetch", mock);
    const deltas: string[] = [];
    const r = await generate(
      { OPENAI_API_KEY: "test-key" },
      "Refund question",
      [],
      new AbortController().signal,
      (p) => deltas.push(p),
    );
    expect(r.text).toContain("[refund-pro]");
    expect(r.inputTokens).toBe(123);
    expect(r.outputTokens).toBe(12);
    expect(r.estimated).toBe(false);
    expect(deltas).toHaveLength(1);
    const sent = JSON.parse(mock.mock.calls[0][1].body);
    expect(sent.stream_options.include_usage).toBe(true);
    expect(sent.max_completion_tokens).toBe(400);
  });
  it("rejects HTTP 429 without exposing response secrets", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response("sensitive provider detail", { status: 429 }),
        ),
    );
    await expect(
      generate(
        { OPENAI_API_KEY: "test-key" },
        "Question",
        [],
        new AbortController().signal,
        () => {},
      ),
    ).rejects.toThrow("rate limit");
  });
  it("rejects unsupported citations and hands off before displaying model prose", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        stream([
          {
            choices: [
              {
                delta: {
                  content: "Your refund is guaranteed [invented-policy].",
                },
              },
            ],
          },
        ]),
      ),
    );
    const r = await runAgent(
      await newSession({}),
      "What is the refund policy?",
      "chat",
      "none",
      { OPENAI_API_KEY: "test-key" },
      new AbortController().signal,
      () => {},
      true,
    );
    expect(r.escalated).toBe(true);
    expect(r.content).not.toContain("guaranteed");
    expect(r.content).toContain("citation verification");
  });
  it("streams a citation-verified answer and reports actual cost inputs", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        stream([
          {
            choices: [
              {
                delta: {
                  content:
                    "Pro refunds require payment within 14 days and usage below 100 calls. [refund-pro]",
                },
              },
            ],
          },
          {
            choices: [],
            usage: { prompt_tokens: 1000, completion_tokens: 100 },
          },
        ]),
      ),
    );
    const r = await runAgent(
      await newSession({}),
      "What is the refund policy?",
      "chat",
      "none",
      { OPENAI_API_KEY: "test-key" },
      new AbortController().signal,
      () => {},
      true,
    );
    expect(r.escalated).not.toBe(true);
    expect(r.metrics?.tokensEstimated).toBe(false);
    expect(r.metrics?.cost).toBeCloseTo(0.00056);
  });
});
