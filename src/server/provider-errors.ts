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
  throw providerErrorForStatus(response.status);
}

export function providerErrorForStatus(status: number): ProviderError {
  if (status === 429)
    return new ProviderError("Model rate limit reached", "rate_limit");
  if ([400, 401, 402, 403, 404].includes(status))
    return new ProviderError(
      "Model credentials or configuration are unavailable",
      "configuration",
    );
  if (status === 408 || status === 504)
    return new ProviderError("Model request timed out", "timeout");
  return new ProviderError("Model service unavailable", "unavailable");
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
