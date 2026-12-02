import type { Env } from "../shared";
import type { Generation } from "./model";
import { providerIO, providerResponse } from "./provider-errors";
export async function generateOpenAI(
  env: Env,
  model: string,
  system: string,
  prompt: string,
  history: { role: string; content: string }[],
  signal: AbortSignal,
  delta: (text: string) => void,
  maxTokens: number,
): Promise<Generation> {
  const messages = [
    { role: "system", content: system },
    ...history.slice(-8),
    { role: "user", content: prompt },
  ];
  const response = await providerIO(
    () =>
      fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.OPENAI_API_KEY!.trim()}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          stream: true,
          stream_options: { include_usage: true },
          max_completion_tokens: maxTokens,
          messages,
        }),
        signal: AbortSignal.any([
          signal,
          AbortSignal.timeout(Number(env.OPENAI_TIMEOUT_MS) || 15000),
        ]),
      }),
    signal,
  );
  await providerResponse(response);
  const reader = response.body!.getReader(),
    decoder = new TextDecoder();
  let buffer = "",
    text = "",
    inputTokens: number | undefined,
    outputTokens: number | undefined,
    completed = false,
    truncated = false;
  function parseLine(line: string) {
    if (!line.startsWith("data:")) return;
    const payload = line.slice(5).trim();
    if (payload === "[DONE]") {
      completed = true;
      return;
    }
    if (!payload) return;
    const data = JSON.parse(payload);
    if (data.error) throw new Error("Model stream failed");
    const choice = data.choices?.[0];
    if (
      choice?.finish_reason === "length" ||
      choice?.finish_reason === "content_filter"
    )
      truncated = true;
    const piece = choice?.delta?.content;
    if (typeof piece === "string") {
      text += piece;
      delta(piece);
    }
    if (
      Number.isFinite(data.usage?.prompt_tokens) &&
      Number.isFinite(data.usage?.completion_tokens)
    ) {
      inputTokens = data.usage.prompt_tokens;
      outputTokens = data.usage.completion_tokens;
    }
  }
  try {
    while (true) {
      const { value, done } = await providerIO(() => reader.read(), signal);
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) parseLine(line);
    }
    buffer += decoder.decode();
    if (buffer.trim()) parseLine(buffer);
    if (!completed || truncated)
      throw new Error("Model response was interrupted before completion");
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  if (!text.trim()) throw new Error("Empty model response");
  return {
    text,
    inputTokens:
      inputTokens ??
      Math.ceil(messages.reduce((sum, m) => sum + m.content.length, 0) / 4),
    outputTokens: outputTokens ?? Math.ceil(text.length / 4),
    estimated: inputTokens === undefined || outputTokens === undefined,
  };
}
