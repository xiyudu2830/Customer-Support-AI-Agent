import { loadEnv } from "vite";
import { generate } from "../src/server/model";
import { providerConfig } from "../src/server/provider";

const env = { ...loadEnv("development", process.cwd(), ""), ...process.env };
if (!env.OPENAI_API_KEY?.trim()) {
  console.error(
    "FAIL: Configure OPENAI_API_KEY locally before verifying failover.",
  );
  process.exitCode = 1;
} else {
  try {
    // Only this in-memory request uses an invalid Gemini key. Hosted settings and .env are untouched.
    const result = await generate(
      {
        ...env,
        AI_PROVIDER: "gemini",
        GEMINI_API_KEY: "invalid-key-for-relay-failover-verification",
        OPENAI_FALLBACK_ENABLED: "true",
        MODEL_MAX_OUTPUT_TOKENS: "80",
      },
      "Policy [refund-pro]: Pro refunds require payment within 14 days and usage below 100 API calls. State this policy briefly and cite [refund-pro].",
      [],
      new AbortController().signal,
      () => {},
    );
    if (
      result.provider !== "openai" ||
      !result.text.includes("[refund-pro]") ||
      result.attempts?.length !== 2
    )
      throw new Error("The backup did not return a completed cited answer");
    const rates = providerConfig(env, "openai");
    console.log(
      JSON.stringify(
        {
          status: "passed",
          attempts: result.attempts,
          model: result.model,
          inputTokens: result.inputTokens,
          outputTokens: result.outputTokens,
          estimatedOpenAICost:
            (result.inputTokens * rates.inputRate +
              result.outputTokens * rates.outputRate) /
            1e6,
          hostedEnvironmentChanged: false,
        },
        null,
        2,
      ),
    );
  } catch {
    console.error(
      "FAIL: Failover verification did not complete. Check the OpenAI key, model, credits, and network. No hosted settings were changed.",
    );
    process.exitCode = 1;
  }
}
