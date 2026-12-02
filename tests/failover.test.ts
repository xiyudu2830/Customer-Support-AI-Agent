import { afterEach, describe, expect, it, vi } from "vitest";
import { generate } from "../src/server/model";
import { providerConfig, modelProvider } from "../src/server/provider";
import type { Env, D1Database } from "../src/shared";

const settings: Env = {
  AI_PROVIDER: "gemini",
  GEMINI_API_KEY: "gemini-test",
  OPENAI_API_KEY: "openai-test",
};
function openai(text = "A verified policy [refund-pro].") {
  return new Response(
    `data: ${JSON.stringify({ choices: [{ delta: { content: text } }], usage: { prompt_tokens: 100, completion_tokens: 12 } })}\n\ndata: [DONE]\n\n`,
  );
}
function gemini(finish = "STOP", text = "A Gemini policy [refund-pro].") {
  return new Response(
    `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: finish }], usageMetadata: { promptTokenCount: 200, candidatesTokenCount: 20 } })}\n\n`,
  );
}
function request(
  env: Env = settings,
  signal = new AbortController().signal,
  delta: (text: string) => void = () => {},
  fallback?: (reason: string) => void,
) {
  return generate(env, "Question", [], signal, delta, fallback);
}
afterEach(() => vi.unstubAllGlobals());
describe("Bounded Gemini to OpenAI failover", () => {
  it("validates prices and treats a whitespace-padded disable flag consistently", () => {
    expect(
      providerConfig(
        { INPUT_COST_PER_MILLION: "NaN", OUTPUT_COST_PER_MILLION: "-2" },
        "openai",
      ),
    ).toMatchObject({ inputRate: 0.4, outputRate: 1.6 });
    expect(
      providerConfig(
        { INPUT_COST_PER_MILLION: "0", OUTPUT_COST_PER_MILLION: "0" },
        "openai",
      ),
    ).toMatchObject({ inputRate: 0, outputRate: 0 });
    expect(
      modelProvider({ ...settings, OPENAI_FALLBACK_ENABLED: " FALSE " })
        .fallbackEnabled,
    ).toBe(false);
  });
  it("uses Gemini alone while it is healthy", async () => {
    const fetch = vi.fn().mockResolvedValue(gemini());
    vi.stubGlobal("fetch", fetch);
    const answer = await request();
    expect(answer.provider).toBe("gemini");
    expect(answer.attempts?.map((a) => a.status)).toEqual(["completed"]);
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("does not fail over or report a provider outage when a consumer stops completed output", async () => {
    const abort = new AbortController();
    const fetch = vi.fn().mockResolvedValue(gemini());
    vi.stubGlobal("fetch", fetch);
    await expect(
      request(settings, abort.signal, () =>
        abort.abort(new Error("User stopped")),
      ),
    ).rejects.toThrow("User stopped");
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("counts both network attempts and refuses any further generation at the cap", async () => {
    let calls = 0;
    const db = {
      prepare: () => ({
        bind: (maximum: number) => ({
          first: async () => (calls < maximum ? { calls: ++calls } : null),
        }),
      }),
    } as unknown as D1Database;
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(openai());
    vi.stubGlobal("fetch", fetch);
    const settingsWithBudget = { ...settings, DB: db, MAX_MODEL_CALLS: "2" };
    await expect(request(settingsWithBudget)).resolves.toMatchObject({
      provider: "openai",
    });
    await expect(request(settingsWithBudget)).rejects.toThrow(
      "budget is exhausted",
    );
    expect(calls).toBe(2);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it.each([400, 401, 402, 403, 404, 408, 429, 500, 503, 504])(
    "uses exactly one backup after Gemini HTTP %s",
    async (status) => {
      const fetch = vi
        .fn()
        .mockResolvedValueOnce(
          new Response("sensitive upstream detail", { status }),
        )
        .mockResolvedValueOnce(openai());
      vi.stubGlobal("fetch", fetch);
      const fallback = vi.fn();
      const answer = await request(settings, undefined, undefined, fallback);
      expect(answer.provider).toBe("openai");
      expect(answer.model).toBe("gpt-4.1-mini");
      expect(answer.attempts?.map((a) => a.status)).toEqual([
        "failed",
        "completed",
      ]);
      expect(JSON.stringify(answer)).not.toContain("sensitive upstream detail");
      expect(fallback).toHaveBeenCalledOnce();
      expect(fetch.mock.calls.map((c) => String(c[0]))).toEqual([
        expect.stringContaining("generativelanguage.googleapis.com"),
        expect.stringContaining("api.openai.com"),
      ]);
      expect(
        JSON.parse(fetch.mock.calls[1][1].body).max_completion_tokens,
      ).toBe(400);
    },
  );
  it("uses the backup directly if an explicitly preferred Gemini key is missing", async () => {
    const fetch = vi.fn().mockResolvedValue(openai());
    vi.stubGlobal("fetch", fetch);
    const answer = await request({ ...settings, GEMINI_API_KEY: undefined });
    expect(fetch).toHaveBeenCalledOnce();
    expect(String(fetch.mock.calls[0][0])).toContain("api.openai.com");
    expect(answer.attempts?.map((a) => a.status)).toEqual([
      "skipped",
      "completed",
    ]);
  });
  it.each(["network", "timeout"])(
    "switches on a %s failure",
    async (reason) => {
      const error =
        reason === "timeout"
          ? new DOMException("timeout", "TimeoutError")
          : new TypeError("sensitive connection error");
      const fetch = vi
        .fn()
        .mockRejectedValueOnce(error)
        .mockResolvedValueOnce(openai());
      vi.stubGlobal("fetch", fetch);
      const answer = await request();
      expect(answer.provider).toBe("openai");
      expect(answer.attempts?.[0].reason).toBe(reason);
    },
  );
  it("recovers from a provider error frame without bypassing prompt safety feedback", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          'data: {"error":{"code":503,"message":"private provider detail"}}\n\n',
        ),
      )
      .mockResolvedValueOnce(openai());
    vi.stubGlobal("fetch", fetch);
    const result = await request();
    expect(result.provider).toBe("openai");
    expect(result.attempts?.[0].reason).toBe("unavailable");
    fetch
      .mockReset()
      .mockResolvedValue(
        new Response('data: {"promptFeedback":{"blockReason":"SAFETY"}}\n\n'),
      );
    await expect(request()).rejects.toThrow("blocked");
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("discards partial Gemini deltas before switching to the backup", async () => {
    const first = new Response(
      'data: {"candidates":[{"content":{"parts":[{"text":"partial unsupported Gemini text"}]}}]}\n\n',
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(openai()),
    );
    const deltas: string[] = [];
    const answer = await request(settings, undefined, (text) =>
      deltas.push(text),
    );
    expect(deltas.join("")).toBe(answer.text);
    expect(deltas.join("")).not.toContain("unsupported Gemini");
  });
  it.each(["SAFETY", "MAX_TOKENS"])(
    "does not bypass a %s response using the backup",
    async (finish) => {
      const fetch = vi.fn().mockResolvedValue(gemini(finish));
      vi.stubGlobal("fetch", fetch);
      await expect(request()).rejects.toThrow("before completion");
      expect(fetch).toHaveBeenCalledOnce();
    },
  );
  it("respects the explicit fallback disable switch", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 401 }));
    vi.stubGlobal("fetch", fetch);
    await expect(
      request({ ...settings, OPENAI_FALLBACK_ENABLED: "false" }),
    ).rejects.toThrow("credentials");
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("does not attempt an unconfigured backup", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 429 }));
    vi.stubGlobal("fetch", fetch);
    await expect(
      request({ ...settings, OPENAI_API_KEY: undefined }),
    ).rejects.toThrow("rate limit");
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("never attempts a backup when the caller interrupts", async () => {
    const abort = new AbortController();
    const fetch = vi.fn().mockImplementation(() => {
      abort.abort(new Error("User stopped"));
      return Promise.reject(new TypeError("aborted"));
    });
    vi.stubGlobal("fetch", fetch);
    await expect(request(settings, abort.signal)).rejects.toThrow(
      "User stopped",
    );
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("checks cancellation again immediately before the backup network request", async () => {
    const abort = new AbortController();
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 429 }));
    vi.stubGlobal("fetch", fetch);
    await expect(
      request(settings, abort.signal, undefined, () =>
        abort.abort(new Error("User stopped")),
      ),
    ).rejects.toThrow("User stopped");
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("stops after both providers fail and does not loop", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response("secret detail", { status: 503 }));
    vi.stubGlobal("fetch", fetch);
    try {
      await request();
      throw Error("Expected failure");
    } catch (error) {
      expect(error).toMatchObject({
        attempts: [
          expect.objectContaining({ provider: "gemini", status: "failed" }),
          expect.objectContaining({ provider: "openai", status: "failed" }),
        ],
      });
      expect(String(error)).not.toContain("secret detail");
    }
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("charges each actual attempt against the same cap and will not overrun it", async () => {
    let calls = 0;
    const db = {
      prepare: () => ({
        bind: (maximum: number) => ({
          first: async () => (calls < maximum ? { calls: ++calls } : null),
        }),
      }),
    } as unknown as D1Database;
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 429 }));
    vi.stubGlobal("fetch", fetch);
    await expect(
      request({ ...settings, DB: db, MAX_MODEL_CALLS: "1" }),
    ).rejects.toThrow("budget is exhausted");
    expect(calls).toBe(1);
    expect(fetch).toHaveBeenCalledOnce();
  });
});
