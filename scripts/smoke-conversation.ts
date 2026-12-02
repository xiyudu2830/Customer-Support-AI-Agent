import type { Message } from "../src/shared";

const origin = new URL(process.argv[2] || "http://127.0.0.1:8791").origin;
const run = crypto.randomUUID();
const usage: Message["metrics"][] = [];
const results: {
  question: string;
  resolution?: string;
  sources: string[];
  answer: string;
}[] = [];
let cookie = "";
async function request(path: string, body?: unknown) {
  const response = await fetch(
    `${origin}${path}?conversationSmoke=${run}-${crypto.randomUUID()}`,
    {
      method: body === undefined ? "GET" : "POST",
      headers: {
        ...(body === undefined
          ? {}
          : { "Content-Type": "application/json", Origin: origin }),
        ...(cookie ? { cookie } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(60000),
    },
  );
  if (!response.ok)
    throw new Error(
      `Conversation check failed: ${path} HTTP ${response.status}`,
    );
  return response;
}
async function startSession() {
  const response = await request("/api/session", { profile: "pro" });
  cookie = response.headers.get("set-cookie")?.split(";")[0] || "";
  if (!cookie) throw new Error("No session cookie was issued");
  await response.arrayBuffer();
}
async function turn(question: string) {
  const response = await request("/api/chat", {
    message: question,
    mode: "chat",
  });
  const stream = await response.text();
  const done = stream
    .split("\n\n")
    .find((block) => block.startsWith("event: done\n"));
  if (!done) throw new Error("No completion event");
  const answer: Message = JSON.parse(done.split("\ndata: ")[1]).message;
  if (answer.escalated || answer.action)
    throw new Error(
      `An ordinary conversation unexpectedly handed off or acted: ${question}`,
    );
  usage.push(answer.metrics);
  results.push({
    question,
    resolution: answer.resolution,
    sources: answer.citations?.map((s) => s.id) || [],
    answer: answer.content,
  });
  return answer;
}
function check(condition: unknown, detail: string): asserts condition {
  if (!condition) throw new Error(detail);
}

await startSession();
const intro = await turn("What can you do for me?");
check(
  intro.resolution === "conversation" && intro.metrics?.inputTokens === 0,
  "Capability discovery should be model-free",
);
const about = await turn("Are you an AI? Where do your answers come from?");
check(
  about.resolution === "conversation",
  "The assistant should explain itself",
);
const unclear = await turn("My API request is failing");
check(
  unclear.resolution === "clarification" && unclear.metrics?.inputTokens === 0,
  "A vague API issue should request an error code",
);
const api = await turn("It says 401 Unauthorized");
check(
  api.citations?.some((s) => s.id === "api-troubleshooting") &&
    /bearer|authorization|active.{0,10}key/i.test(api.content),
  "API troubleshooting should give a supported next step",
);
const invite = await turn("How do I invite a colleague?");
check(
  invite.citations?.some((s) => s.id === "team-members"),
  "Team invitation evidence was not retrieved",
);
const duration = await turn("How long is the invitation valid?");
check(
  duration.content.includes("72"),
  "The invitation follow-up should preserve context and the actual policy duration",
);
await startSession();
const paraphrase = await turn(
  "It throws me back to the welcome screen whenever I try to enter",
);
check(
  paraphrase.steps?.some((s) => s.id === "interpret_request") &&
    paraphrase.supportContext?.topic === "security",
  "An unfamiliar sign-in paraphrase should be interpreted and grounded",
);
const restored = await (await request("/api/session")).json();
check(
  restored.messages.at(-1)?.supportContext?.topic === "security",
  "Interpreted context should survive session restoration",
);
console.log(
  JSON.stringify(
    {
      origin,
      status: "passed",
      results,
      inputTokens: usage.reduce((sum, m) => sum + (m?.inputTokens || 0), 0),
      outputTokens: usage.reduce((sum, m) => sum + (m?.outputTokens || 0), 0),
      estimatedCost: usage.reduce((sum, m) => sum + (m?.cost || 0), 0),
      usageIncomplete: usage.some((m) => m?.usageIncomplete),
    },
    null,
    2,
  ),
);
console.log(
  "This check makes live model requests when the target has a provider configured.",
);
