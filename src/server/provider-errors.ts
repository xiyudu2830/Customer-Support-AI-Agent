export type ProviderFailure =
  | "configuration"
  | "rate_limit"
  | "unavailable"
  | "timeout"
  | "network"
  | "incomplete_stream";

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly reason: ProviderFailure,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export async function providerResponse(response: Response): Promise<void> {
  if (response.ok && response.body) return;
  await response.body?.cancel().catch(() => {});
  if (response.status === 429)
    throw new ProviderError("Model rate limit reached", "rate_limit");
  if ([400, 401, 402, 403, 404].includes(response.status))
    throw new ProviderError(
      "Model credentials or configuration are unavailable",
      "configuration",
    );
  if (response.status === 408 || response.status === 504)
    throw new ProviderError("Model request timed out", "timeout");
  throw new ProviderError("Model service unavailable", "unavailable");
}

export async function providerIO<T>(
  operation: () => Promise<T>,
  signal: AbortSignal,
): Promise<T> {
  signal.throwIfAborted();
  try {
    return await operation();
  } catch (error) {
    signal.throwIfAborted();
    if (error instanceof Error && error.name === "TimeoutError")
      throw new ProviderError("Model request timed out", "timeout");
    throw new ProviderError("Model connection failed", "network");
  }
}
