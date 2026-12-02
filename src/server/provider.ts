import type { Env } from "../shared";
function rate(value: string | undefined, fallback: number) {
  if (value === undefined || !value.trim()) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export function providerConfig(env: Env, id: "gemini" | "openai") {
  const gemini = id === "gemini";
  return {
    id,
    model: gemini
      ? (env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite").replace(
          /^models\//,
          "",
        )
      : env.OPENAI_MODEL?.trim() || "gpt-4.1-mini",
    enabled: !!(gemini ? env.GEMINI_API_KEY : env.OPENAI_API_KEY)?.trim(),
    inputRate: rate(
      gemini ? env.GEMINI_INPUT_COST_PER_MILLION : env.INPUT_COST_PER_MILLION,
      gemini ? 0 : 0.4,
    ),
    outputRate: rate(
      gemini ? env.GEMINI_OUTPUT_COST_PER_MILLION : env.OUTPUT_COST_PER_MILLION,
      gemini ? 0 : 1.6,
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
    env.OPENAI_FALLBACK_ENABLED?.trim().toLowerCase() !== "false" &&
    providerConfig(env, "openai").enabled;
  return {
    ...primary,
    enabled: primary.enabled || fallbackEnabled,
    fallbackEnabled,
  };
}
