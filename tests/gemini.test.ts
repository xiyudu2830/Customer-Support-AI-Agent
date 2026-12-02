import { afterEach, describe, expect, it, vi } from "vitest";
import { generate } from "../src/server/model";
import { modelProvider } from "../src/server/provider";
import { runAgent } from "../src/server/agent";
import { newSession } from "../src/server/store";

function stream(parts: unknown[]) {
  return new Response(
    parts.map((p) => `data: ${JSON.stringify(p)}\n\n`).join(""),
  );
}
afterEach(() => vi.unstubAllGlobals());
describe("Gemini provider", () => {
  it("cancels rejected output instead of leaving generation running upstream", async () => {
    const cancel = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(
                new TextEncoder().encode(
                  'data: {"candidates":[{"finishReason":"SAFETY"}]}\n\n',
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
        { GEMINI_API_KEY: "test" },
        "Question",
        [],
        new AbortController().signal,
        () => {},
      ),
    ).rejects.toThrow("before completion");
    expect(cancel).toHaveBeenCalledOnce();
  });
  it("prefers Gemini when both keys are present and permits an explicit OpenAI selection", () => {
    expect(
      modelProvider({ OPENAI_API_KEY: "test", GEMINI_API_KEY: "test" }).id,
    ).toBe("gemini");
    expect(
      modelProvider({
        AI_PROVIDER: "openai",
        OPENAI_API_KEY: "test",
        GEMINI_API_KEY: "test",
      }).id,
    ).toBe("openai");
    expect(
      modelProvider({ AI_PROVIDER: "gemini", OPENAI_API_KEY: "test" }).enabled,
    ).toBe(true);
  });
  it("streams text, filters thought parts, records all output usage, and keeps the key out of the URL", async () => {
    const mock = vi.fn().mockResolvedValue(
      stream([
        {
          candidates: [
            {
              content: {
                parts: [
                  { text: "private reasoning", thought: true },
                  {
                    text: "Pro refunds require a payment within 14 days. [refund-pro]",
                  },
                ],
              },
              finishReason: "STOP",
            },
          ],
          usageMetadata: {
            promptTokenCount: 120,
            candidatesTokenCount: 20,
            thoughtsTokenCount: 5,
          },
        },
      ]),
    );
    vi.stubGlobal("fetch", mock);
    const answer = await generate(
      { GEMINI_API_KEY: "test-gemini" },
      "Question",
      [
        { role: "user", content: "Hello" },
        { role: "assistant", content: "Hi" },
      ],
      new AbortController().signal,
      () => {},
    );
    expect(answer.text).not.toContain("private reasoning");
    expect(answer.outputTokens).toBe(25);
    expect(answer.inputTokens).toBe(120);
    expect(answer.estimated).toBe(false);
    const [url, options] = mock.mock.calls[0];
    expect(url).toContain(":streamGenerateContent?alt=sse");
    expect(url).not.toContain("test-gemini");
    const sent = JSON.parse(options.body);
    expect(sent.generationConfig.maxOutputTokens).toBe(400);
    expect(sent.contents[1].role).toBe("model");
  });
  it.each(["MAX_TOKENS", "SAFETY"])(
    "rejects %s responses before displaying unsupported text",
    async (finishReason) => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          stream([
            {
              candidates: [
                {
                  content: { parts: [{ text: "Partial answer" }] },
                  finishReason,
                },
              ],
            },
          ]),
        ),
      );
      await expect(
        generate(
          { GEMINI_API_KEY: "test" },
          "Question",
          [],
          new AbortController().signal,
          () => {},
        ),
      ).rejects.toThrow("before completion");
    },
  );
  it("rejects a connection that closes without a STOP finish reason", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          stream([
            { candidates: [{ content: { parts: [{ text: "Partial" }] } }] },
          ]),
        ),
    );
    await expect(
      generate(
        { GEMINI_API_KEY: "test" },
        "Question",
        [],
        new AbortController().signal,
        () => {},
      ),
    ).rejects.toThrow("before completion");
  });
  it("uses a handoff if both Gemini and its OpenAI backup reject requests", async () => {
    const mock = vi.fn().mockResolvedValue(new Response(null, { status: 429 }));
    vi.stubGlobal("fetch", mock);
    const answer = await runAgent(
      await newSession({}),
      "What is my refund policy?",
      "chat",
      "none",
      { GEMINI_API_KEY: "test", OPENAI_API_KEY: "test" },
      new AbortController().signal,
      () => {},
      true,
    );
    expect(answer.escalated).toBe(true);
    expect(mock).toHaveBeenCalledTimes(2);
    expect(mock.mock.calls[0][0]).toContain(
      "generativelanguage.googleapis.com",
    );
    expect(mock.mock.calls[1][0]).toContain("api.openai.com");
  });
  it("verifies Gemini policy citations and reports configured free-tier cost", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        stream([
          {
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: "Pro refunds have a 14-day window. [refund-pro]",
                    },
                  ],
                },
                finishReason: "STOP",
              },
            ],
            usageMetadata: {
              promptTokenCount: 200,
              candidatesTokenCount: 30,
            },
          },
        ]),
      ),
    );
    const answer = await runAgent(
      await newSession({}),
      "What is my refund policy?",
      "chat",
      "none",
      { GEMINI_API_KEY: "test" },
      new AbortController().signal,
      () => {},
      true,
    );
    expect(answer.escalated).not.toBe(true);
    expect(answer.metrics?.model).toBe("gemini-3.5-flash-lite");
    expect(answer.metrics?.cost).toBe(0);
  });
});
