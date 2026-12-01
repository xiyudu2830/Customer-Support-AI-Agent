import { afterEach, describe, expect, it, vi } from "vitest";
import { requestChat } from "../src/client/transport";
const body = {
  message: "Where are my invoices?",
  mode: "voice" as const,
  scenario: "none" as const,
};
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Interrupted session recovery", () => {
  it("retries a rejected busy turn and sends it once the lease releases", async () => {
    vi.useFakeTimers();
    const accepted = new Response("stream");
    const mock = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ code: "SESSION_BUSY" }, { status: 409 }),
      )
      .mockResolvedValueOnce(accepted);
    vi.stubGlobal("fetch", mock);
    const promise = requestChat(body, new AbortController().signal);
    await vi.runAllTimersAsync();
    expect(await promise).toBe(accepted);
    expect(mock).toHaveBeenCalledTimes(2);
  });
  it("never retries an unconfirmed network failure or a non-busy conflict", async () => {
    const mock = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network disconnected"));
    vi.stubGlobal("fetch", mock);
    await expect(
      requestChat(body, new AbortController().signal),
    ).rejects.toThrow("Network disconnected");
    expect(mock).toHaveBeenCalledTimes(1);
    mock.mockResolvedValueOnce(
      Response.json({ error: "Different conflict" }, { status: 409 }),
    );
    expect((await requestChat(body, new AbortController().signal)).status).toBe(
      409,
    );
    expect(mock).toHaveBeenCalledTimes(2);
  });
  it("does not retry rate limits", async () => {
    const mock = vi.fn().mockResolvedValue(new Response(null, { status: 429 }));
    vi.stubGlobal("fetch", mock);
    expect((await requestChat(body, new AbortController().signal)).status).toBe(
      429,
    );
    expect(mock).toHaveBeenCalledTimes(1);
  });
  it("stops queued retries when the new turn is interrupted", async () => {
    vi.useFakeTimers();
    const abort = new AbortController();
    const mock = vi.fn().mockImplementation(() => {
      queueMicrotask(() => abort.abort(new Error("Stopped")));
      return Response.json({ code: "SESSION_BUSY" }, { status: 409 });
    });
    vi.stubGlobal("fetch", mock);
    await expect(requestChat(body, abort.signal)).rejects.toThrow("Stopped");
    expect(mock).toHaveBeenCalledTimes(1);
  });
});
