export {};
const origin = new URL(process.argv[2] || "http://127.0.0.1:8787").origin;
const runId = crypto.randomUUID();
let requestNumber = 0;
function endpoint(path: string) {
  const url = new URL(path, origin);
  url.searchParams.set("smoke", `${runId}-${requestNumber++}`);
  return url;
}
async function checked(path: string, init?: RequestInit) {
  const response = await fetch(endpoint(path), {
    ...init,
    signal: init?.signal
      ? AbortSignal.any([init.signal, AbortSignal.timeout(45000)])
      : AbortSignal.timeout(45000),
  });
  if (!response.ok)
    throw new Error(`Smoke check failed at ${path}: HTTP ${response.status}`);
  return response;
}
const health = await (await checked("/api/health")).json();
const sessionResponse = await checked("/api/session");
const cookie = sessionResponse.headers.get("set-cookie")?.split(";")[0];
if (!cookie) throw new Error("A session cookie was not issued.");
async function turn(message: string, mode = "chat") {
  const response = await checked("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie: cookie! },
    body: JSON.stringify({ message, mode }),
  });
  const stream = await response.text();
  const block = stream
    .split("\n\n")
    .find((event) => event.startsWith("event: done\n"));
  if (!block)
    throw new Error("A streamed response ended without a completion event.");
  return JSON.parse(block.split("\ndata: ")[1]).message;
}
const policy = await turn("Am I eligible for a refund on my Pro plan?");
if (
  policy.escalated ||
  !policy.citations?.some(
    (source: { id: string }) => source.id === "refund-pro",
  )
)
  throw new Error("Refund policy grounding failed.");
const action = await turn("Please issue my refund");
if (action.action?.status !== "completed")
  throw new Error("The simulated refund was not completed.");
const recall = await turn("What is the status of that refund?", "voice");
if (!recall.content.includes(action.action.id))
  throw new Error("Voice-mode action recall failed.");
const retry = await turn("Please issue my refund");
if (retry.action?.id !== action.action.id)
  throw new Error(
    "A repeated simulated action did not return its existing receipt.",
  );
const handoff = await turn("What is the weather in Paris tomorrow?");
if (!handoff.escalated || handoff.action?.type !== "handoff")
  throw new Error("Out-of-scope escalation failed.");
const restored = await (
  await checked("/api/session", { headers: { cookie } })
).json();
if (restored.messages.length !== 10 || restored.busyUntil !== 0)
  throw new Error("Session restoration failed.");
const interruption = new AbortController();
const interruptedResponse = await checked("/api/chat", {
  method: "POST",
  headers: { "Content-Type": "application/json", cookie },
  body: JSON.stringify({ message: "What is the refund policy?" }),
  signal: interruption.signal,
});
const interruptedReader = interruptedResponse.body!.getReader();
await interruptedReader.read();
interruption.abort();
await interruptedReader.cancel().catch(() => {});
let continuation: Response | undefined;
for (let attempt = 0; attempt < 8; attempt++) {
  continuation = await fetch(endpoint("/api/chat"), {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify({ message: "Where are my invoices?", mode: "voice" }),
    signal: AbortSignal.timeout(45000),
  });
  if (continuation.status !== 409) break;
  await continuation.arrayBuffer();
  await new Promise((resolve) => setTimeout(resolve, (attempt + 1) * 100));
}
if (!continuation?.ok || !(await continuation.text()).includes("event: done"))
  throw new Error("The session did not resume after interruption.");
const resumed = await (
  await checked("/api/session", { headers: { cookie } })
).json();
if (!resumed.messages.some((m: { interrupted?: boolean }) => m.interrupted))
  throw new Error("The interrupted turn was not preserved.");
console.log(
  JSON.stringify(
    {
      origin,
      status: "passed",
      mode: health.mode,
      retrieval: health.retrieval,
      storage: health.storage,
      checks: [
        "grounded policy",
        "simulated refund",
        "voice-mode action recall",
        "idempotency",
        "out-of-scope handoff",
        "session restoration",
        "HTTP stream interruption and voice-mode continuation",
      ],
    },
    null,
    2,
  ),
);
console.log(
  "Voice-mode HTTP checks do not verify microphone capture or acoustic interruption.",
);
