import { loadEnv } from "vite";
import { generate } from "../src/server/model";
import { retrieve } from "../src/server/retrieval";
import { modelProvider } from "../src/server/provider";

const env = { ...loadEnv("development", process.cwd(), ""), ...process.env };
let failed = false;
if (env.QDRANT_URL) {
  try {
    const result = await retrieve("What is the refund policy?", "starter", env);
    if (
      result.sources[0]?.id !== "refund-starter" ||
      result.sources.some((s) => s.tier !== "starter" && s.tier !== "all")
    )
      throw new Error("Policy retrieval failed");
    console.log(
      "PASS: Qdrant returned the Starter refund policy with the expected tier filter.",
    );
  } catch {
    failed = true;
    console.error(
      "FAIL: Qdrant verification failed. Check the URL, API key, and collection, then run npm run db:seed.",
    );
  }
} else
  console.log(
    "SKIP: QDRANT_URL is not configured; the app uses its embedded demo index.",
  );
if (modelProvider(env).enabled) {
  try {
    const result = await generate(
      env,
      "Policy [refund-pro]: Pro refunds require a payment within 14 days and usage below 100 API calls. Question: What is the Pro refund policy? Answer briefly and cite [refund-pro].",
      [],
      new AbortController().signal,
      () => {},
    );
    if (!result.text.includes("[refund-pro]"))
      throw new Error("Missing citation");
    console.log(
      `PASS: ${result.model || modelProvider(env).model} returned a completed, cited answer (${result.inputTokens} input / ${result.outputTokens} output tokens${result.estimated ? ", estimated" : ", provider usage"}).`,
    );
    if (result.attempts?.some((attempt) => attempt.status !== "completed"))
      console.log(
        "NOTE: The preferred provider did not complete; the configured backup answered.",
      );
  } catch {
    failed = true;
    console.error(
      "FAIL: Model verification failed. Check the API key, selected model, account access, and timeout.",
    );
  }
} else
  console.log(
    "SKIP: No model key is configured; the app uses its deterministic demo renderer.",
  );
if (failed) process.exitCode = 1;
