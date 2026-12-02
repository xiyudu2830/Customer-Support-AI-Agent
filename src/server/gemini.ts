import type { Env } from "../shared";
import type { Generation } from "./model";
import {
  providerIO,
  providerResponse,
  ProviderError,
  providerErrorForStatus,
} from "./provider-errors";

export async function generateGemini(
  env: Env,
  model: string,
  system: string,
  prompt: string,
  history: { role: string; content: string }[],
  signal: AbortSignal,
  delta: (text: string) => void,
  maxTokens: number,
): Promise<Generation> {
  const contents = [
    ...history.slice(-8),
    { role: "user", content: prompt },
  ].map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
  while (contents[0]?.role === "model") contents.shift();
  const response = await providerIO(
    () =>
      fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY!.trim(),
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents,
            generationConfig: { temperature: 0.1, maxOutputTokens: maxTokens },
          }),
          signal: AbortSignal.any([
            signal,
            AbortSignal.timeout(Number(env.OPENAI_TIMEOUT_MS) || 15000),
          ]),
        },
      ),
    signal,
  );
  await providerResponse(response);
  const reader = response.body!.getReader(),
    decoder = new TextDecoder();
  let buffer = "",
    text = "",
    completed = false,
    inputTokens: number | undefined,
    outputTokens: number | undefined;
  function parse(line: string) {
    if (!line.startsWith("data:")) return;
    const value = line.slice(5).trim();
    if (!value) return;
    const data = JSON.parse(value);
    if (data.error) throw providerErrorForStatus(Number(data.error.code));
    if (data.promptFeedback?.blockReason)
      throw new Error("Model response was blocked or interrupted");
    const candidate = data.candidates?.[0];
    if (candidate?.finishReason && candidate.finishReason !== "STOP")
      throw new Error("Model response was interrupted before completion");
    for (const part of candidate?.content?.parts || [])
      if (typeof part.text === "string" && !part.thought) {
        text += part.text;
        delta(part.text);
      }
    if (candidate?.finishReason === "STOP") completed = true;
    const usage = data.usageMetadata;
    if (Number.isFinite(usage?.promptTokenCount))
      inputTokens = usage.promptTokenCount;
    if (Number.isFinite(usage?.candidatesTokenCount))
      outputTokens =
        usage.candidatesTokenCount + (usage.thoughtsTokenCount || 0);
  }
  try {
    while (true) {
      const chunk = await providerIO(() => reader.read(), signal);
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      lines.forEach(parse);
    }
    buffer += decoder.decode();
    if (buffer.trim()) parse(buffer);
    if (!completed || !text.trim())
      throw new ProviderError(
        "Model response was interrupted before completion",
        "incomplete_stream",
      );
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  return {
    text,
    inputTokens:
      inputTokens ??
      Math.ceil(
        (system.length +
          contents.reduce((sum, m) => sum + m.parts[0].text.length, 0)) /
          4,
      ),
    outputTokens: outputTokens ?? Math.ceil(text.length / 4),
    estimated: inputTokens === undefined || outputTokens === undefined,
  };
}
