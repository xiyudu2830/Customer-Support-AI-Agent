import type { Env } from "../shared";
let localCalls = 0;

export async function reserveModelCall(env: Env): Promise<void> {
  const configured = Number(env.MAX_MODEL_CALLS ?? 100);
  const maximum = Number.isFinite(configured)
    ? Math.max(0, Math.floor(configured))
    : 100;
  if (!maximum) throw new Error("The demo model-call budget is exhausted");
  if (env.DB) {
    // Preserve the singleton key across provider changes so switching providers never resets the cap.
    const row = await env.DB.prepare(
      "INSERT INTO model_usage (bucket, calls) VALUES ('openai', 1) ON CONFLICT(bucket) DO UPDATE SET calls = calls + 1 WHERE calls < ? RETURNING calls",
    )
      .bind(maximum)
      .first<{ calls: number }>();
    if (!row) throw new Error("The demo model-call budget is exhausted");
  } else {
    if (localCalls >= maximum)
      throw new Error("The demo model-call budget is exhausted");
    localCalls++;
  }
}
