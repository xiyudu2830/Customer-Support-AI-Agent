import type { Env } from "../shared";

export function modelProvider(env: Env) {
  const gemini =
    env.AI_PROVIDER === "gemini" ||
    (env.AI_PROVIDER !== "openai" && !!env.GEMINI_API_KEY);
  return {
    id: gemini ? "gemini" : "openai",
    model: gemini
      ? (env.GEMINI_MODEL || "gemini-3.5-flash-lite").replace(/^models\//, "")
      : env.OPENAI_MODEL || "gpt-4.1-mini",
    enabled: !!(gemini ? env.GEMINI_API_KEY : env.OPENAI_API_KEY),
    inputRate: Number(
      gemini
        ? env.GEMINI_INPUT_COST_PER_MILLION || 0
        : env.INPUT_COST_PER_MILLION || 0.4,
    ),
    outputRate: Number(
      gemini
        ? env.GEMINI_OUTPUT_COST_PER_MILLION || 0
        : env.OUTPUT_COST_PER_MILLION || 1.6,
    ),
  };
}
