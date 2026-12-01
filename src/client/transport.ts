import type { Scenario } from "../shared";

function delay(ms: number, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, ms);
    signal.addEventListener("abort", abort, { once: true });
  });
}

export async function requestChat(
  body: {
    message: string;
    mode: "chat" | "voice";
    scenario: Scenario;
    turnId?: string;
  },
  signal: AbortSignal,
): Promise<Response> {
  // Retry only a server-confirmed rejection before a turn was accepted.
  // Network failures and accepted streams must never be replayed automatically.
  for (let attempt = 0; ; attempt++) {
    signal.throwIfAborted();
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    if (response.status !== 409 || attempt >= 7) return response;
    const data = await response
      .clone()
      .json()
      .catch(() => null);
    if (data?.code !== "SESSION_BUSY") return response;
    await response.body?.cancel();
    await delay((attempt + 1) * 100, signal);
  }
}

export async function interruptChat(turnId: string): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch("/api/interrupt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ turnId }),
      keepalive: true,
    });
    if (response.ok) return;
    if (response.status !== 409 || attempt === 2)
      throw new Error("Could not confirm the interruption. Please retry.");
  }
}
