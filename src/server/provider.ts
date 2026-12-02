import type { Env } from "../shared";

export function providerConfig(env: Env, id: "gemini" | "openai") {
  const gemini = id === "gemini";
  return {
    id,
    model: gemini
      ? (env.GEMINI_MODEL || "gemini-3.5-flash-lite").replace(/^models\//, "")
      : env.OPENAI_MODEL || "gpt-4.1-mini",
    enabled: !!(gemini ? env.GEMINI_API_KEY : env.OPENAI_API_KEY)?.trim(),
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

export function modelProvider(env: Env) {
  const id =
    env.AI_PROVIDER === "gemini" ||
    (env.AI_PROVIDER !== "openai" && !!env.GEMINI_API_KEY?.trim())
      ? "gemini"
      : "openai";
  const primary = providerConfig(env, id);
  const fallbackEnabled =
    id === "gemini" &&
    env.OPENAI_FALLBACK_ENABLED !== "false" &&
    providerConfig(env, "openai").enabled;
  return {
    ...primary,
    enabled: primary.enabled || fallbackEnabled,
    fallbackEnabled,
  };
}
