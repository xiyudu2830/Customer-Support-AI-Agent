import { describe, it, expect, vi } from "vitest";
import { api } from "../src/server/app";
function req(path: string, body?: unknown, cookie?: string, origin?: string) {
  return new Request(`http://localhost${path}`, {
    method: body !== undefined ? "POST" : "GET",
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
      ...(origin ? { origin } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}
async function session() {
  const r = await api(req("/api/session"), {});
  return {
    data: await r.json(),
    cookie: r.headers.get("set-cookie")!.split(";")[0],
  };
}
describe("Session and streaming API", () => {
  it("streams backup progress and persists the cited OpenAI reply in the same session", async () => {
    const s = await session();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(
        new Response(
          'data: {"choices":[{"delta":{"content":"Pro refunds allow 14 days. [refund-pro]"}}],"usage":{"prompt_tokens":100,"completion_tokens":12}}\n\ndata: [DONE]\n\n',
        ),
      );
    vi.stubGlobal("fetch", fetch);
    try {
      const response = await api(
        req("/api/chat", { message: "What is my refund policy?" }, s.cookie),
        {
          AI_PROVIDER: "gemini",
          GEMINI_API_KEY: "test",
          OPENAI_API_KEY: "test",
        },
      );
      const stream = await response.text();
      expect(stream).toContain('"id":"provider_fallback"');
      expect(stream).toContain('"provider":"openai"');
      expect(stream).toContain("event: done");
      const restored = await (
        await api(req("/api/session", undefined, s.cookie), {})
      ).json();
      expect(restored.messages.at(-1).metrics.provider).toBe("openai");
      expect(restored.messages.at(-1).content).toContain("[refund-pro]");
      expect(restored.busyUntil).toBe(0);
      expect(fetch).toHaveBeenCalledTimes(2);
    } finally {
      vi.unstubAllGlobals();
    }
  }, 10000);
  it("sets an HttpOnly session cookie and restores server history", async () => {
    const s = await session();
    expect(s.cookie).toContain("relay_session");
    const restored = await api(req("/api/session", undefined, s.cookie), {});
    expect((await restored.json()).id).toBe(s.data.id);
  });
  it("does not accept a forged session", async () => {
    const r = await api(
      req(
        "/api/chat",
        { message: "refund" },
        "relay_session=00000000-0000-0000-0000-000000000000",
      ),
      {},
    );
    expect(r.status).toBe(401);
  });
  it("blocks cross-origin mutations", async () => {
    const r = await api(
      req(
        "/api/session",
        { profile: "pro" },
        undefined,
        "https://other.example",
      ),
      {},
    );
    expect(r.status).toBe(403);
  });
  it("accepts an explicitly configured HTTPS frontend through a same-origin proxy", async () => {
    const origin = "https://relay-support-workspace.vercel.app";
    const response = await api(
      req("/api/session", { profile: "pro" }, undefined, origin),
      { PUBLIC_APP_ORIGINS: origin },
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).not.toMatch(/\bdomain=/i);
    const cookie = response.headers.get("set-cookie")!.split(";")[0];
    const session = await response.json();
    const restored = await (
      await api(req("/api/session", undefined, cookie), {})
    ).json();
    expect(restored.id).toBe(session.id);
  });
  it.each([
    "https://relay-support-workspace.vercel.app.attacker.example",
    "https://another-project.vercel.app",
  ])("rejects an unlisted proxy origin: %s", async (origin) => {
    const response = await api(
      req("/api/session", { profile: "pro" }, undefined, origin),
      { PUBLIC_APP_ORIGINS: "https://relay-support-workspace.vercel.app" },
    );
    expect(response.status).toBe(403);
  });
  it("rejects non-origin and insecure allowlist entries", async () => {
    const response = await api(
      req(
        "/api/session",
        { profile: "pro" },
        undefined,
        "https://relay.example",
      ),
      {
        PUBLIC_APP_ORIGINS:
          "https://relay.example/path,http://relay.example,https://user:password@relay.example",
      },
    );
    expect(response.status).toBe(403);
  });
  it("validates message payloads", async () => {
    const s = await session();
    const r = await api(
      req("/api/chat", { message: { text: "invalid" } }, s.cookie),
      {},
    );
    expect(r.status).toBe(400);
  });
  it("rejects unknown profile names", async () => {
    const r = await api(req("/api/session", { profile: "administrator" }), {});
    expect(r.status).toBe(400);
  });
  it("rejects inherited object properties as profile names", async () => {
    const r = await api(req("/api/session", { profile: "__proto__" }), {});
    expect(r.status).toBe(400);
  });
  it("streams real step events and stores the completed conversation", async () => {
    const s = await session();
    const r = await api(
      req("/api/chat", { message: "What is my refund policy?" }, s.cookie),
      {},
    );
    expect(r.headers.get("content-type")).toBe("text/event-stream");
    const text = await r.text();
    expect(text).toContain("event: step");
    expect(text).toContain("event: delta");
    expect(text).toContain("event: done");
    const data = await (
      await api(req("/api/session", undefined, s.cookie), {})
    ).json();
    expect(data.messages).toHaveLength(2);
    expect(data.busyUntil).toBe(0);
  }, 10000);
  it("prevents concurrent turns from racing", async () => {
    const s = await session();
    const first = await api(
      req("/api/chat", { message: "Hello" }, s.cookie),
      {},
    );
    const second = await api(
      req("/api/chat", { message: "Second" }, s.cookie),
      {},
    );
    expect(second.status).toBe(409);
    expect((await second.json()).code).toBe("SESSION_BUSY");
    await first.text();
  }, 10000);
  it("releases an interrupted turn and accepts the next voice request", async () => {
    const s = await session(),
      abort = new AbortController();
    const background: Promise<unknown>[] = [];
    const first = await api(
      new Request(
        req("/api/chat", { message: "What is the refund policy?" }, s.cookie),
        { signal: abort.signal },
      ),
      {},
      { waitUntil: (task) => background.push(task) },
    );
    const reader = first.body!.getReader();
    await reader.read();
    abort.abort();
    while (!(await reader.read()).done) {
      /* Drain the closing stream. */
    }
    expect(background).toHaveLength(1);
    await Promise.all(background);
    const restored = await (
      await api(req("/api/session", undefined, s.cookie), {})
    ).json();
    expect(restored.busyUntil).toBe(0);
    expect(restored.messages.at(-1).interrupted).toBe(true);
    const second = await api(
      req(
        "/api/chat",
        { message: "Where are my invoices?", mode: "voice" },
        s.cookie,
      ),
      {},
    );
    expect(second.status).toBe(200);
    expect(await second.text()).toContain("event: done");
  }, 10000);
  it("bounds request bodies even without Content-Length", async () => {
    const s = await session();
    const r = await api(
      req("/api/chat", { message: "a".repeat(17000) }, s.cookie),
      {},
    );
    expect(r.status).toBe(400);
  });
  it("explicitly interrupts across requests without letting a stale task overwrite the next turn", async () => {
    const s = await session(),
      turnId = crypto.randomUUID();
    const first = await api(
      req(
        "/api/chat",
        { message: "What is the refund policy?", turnId },
        s.cookie,
      ),
      {},
    );
    const reader = first.body!.getReader();
    await reader.read();
    const stop = await api(req("/api/interrupt", { turnId }, s.cookie), {});
    expect((await stop.json()).interrupted).toBe(true);
    const second = await api(
      req(
        "/api/chat",
        { message: "Where are my invoices?", mode: "voice" },
        s.cookie,
      ),
      {},
    );
    const [, text] = await Promise.all([
      (async () => {
        while (!(await reader.read()).done) {}
      })(),
      second.text(),
    ]);
    expect(text).toContain("event: done");
    const current = await (
      await api(req("/api/session", undefined, s.cookie), {})
    ).json();
    expect(current.messages).toHaveLength(4);
    expect(current.messages[1].interrupted).toBe(true);
    expect(current.messages[3].content).toContain("Invoices");
    expect(current.busyUntil).toBe(0);
  }, 10000);
  it("ignores a delayed interruption for an older turn", async () => {
    const s = await session(),
      turnId = crypto.randomUUID();
    const response = await api(
      req("/api/chat", { message: "Hello", turnId }, s.cookie),
      {},
    );
    const wrong = await api(
      req("/api/interrupt", { turnId: crypto.randomUUID() }, s.cookie),
      {},
    );
    expect((await wrong.json()).interrupted).toBe(false);
    expect(await response.text()).toContain("event: done");
  }, 10000);
});
