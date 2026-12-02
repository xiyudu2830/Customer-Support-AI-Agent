# Relay walkthrough transcript

Target: approximately seven minutes including interaction time. Bracketed directions are stage cues, not narration. Perform the voice segment on a working microphone; do not describe acoustic interruption as demonstrated if it did not occur.

## 0:00–0:35 — Introduce the product

[Start on the public Support desk. Keep the webcam clear of the conversation and workflow.]

This is Relay, a customer support agent with streaming chat and live browser voice. It handles policy questions and account requests while showing the evidence and tools behind each response. The public app uses Gemini, Qdrant Cloud, and durable session storage. Customer identities and account actions are simulated, so we can exercise the complete workflow without changing a real account.

[Ask What can you do for me? Point to the support categories without reading the whole response.]

Customers can describe problems naturally. Relay explains its capabilities, asks for missing details, and handles subscriptions, billing, account access, teams, usage, and technical troubleshooting. An unclear question does not immediately create a ticket.

## 0:35–1:30 — Grounded chat

[Click Check refund eligibility. Open Under the hood, then Tool events while the request runs.]

Before answering, Relay checks identity, subscription, and contract status. It then retrieves documents for the verified subscription tier and checks whether there is enough policy evidence. Live status events come from the backend over a streamed HTTP response.

[Open the Refund policy citation.]

This Pro policy keeps the full decision together: payment within fourteen days, usage below one hundred API calls, an active contract, and verified identity. The sample payment is five days old with twelve calls. Asking about eligibility has not issued a refund. The source is visible, with its stable identifier and tier, so the answer can be checked.

## 1:30–2:10 — Multi-step action and memory

[Send Please issue my refund. Copy the receipt reference. Repeat the same request.]

Now I explicitly request the simulated refund. Application code authorizes the action from verified state. The model cannot grant eligibility or invent a completed operation. The receipt is committed before the answer and includes a stable reference. Repeating the request returns the existing receipt in this session. It does not execute another refund.

## 2:10–3:25 — Voice and interruption

[Turn on Voice. Wait for Listening to you. Speak the next line into the microphone.]

What is the status of that refund?

[Let Relay answer. Point to the waveform, transcript, Voice label, and matching reference.]

Voice uses the same conversation and server session as chat. The waveform reflects microphone samples, interim words appear as a live transcript, and the final utterance is submitted once. The previous refund reference is still available.

[Ask the next question. During Relay's spoken answer, speak the interruption.]

How do I integrate the API and handle rate limits?

Actually, where can I download my invoices?

[Observe playback stopping and the invoice response. End Voice.]

New speech stops playback and interrupts the current turn before the next request starts. A turn-specific server acknowledgement and revision checks protect the session from late responses. This uses browser speech recognition and synthesis, so microphone setup and the browser's speech service affect the experience. Stop provides an additional explicit way to interrupt.

## 3:25–4:15 — Grounding and guardrails

[Ask Explain quantum physics. Show the handoff reason in the trace.]

This question clearly falls outside the support service. Relay prepares a simulated specialist handoff instead of inventing an answer. Vague support questions ask for clarification instead. For retrieved answers, scores are heuristics, not probabilities, and both adapters require actual normalized term evidence to prevent unrelated vector collisions.

[In Settings select Enterprise, then request a refund.]

Enterprise refunds follow a different rule: the signed agreement requires an account manager. Identity, contract status, tier restrictions, explicit intent, and sensitive-request rules are separate checks. A confident model response cannot bypass them.

## 4:15–5:10 — Resilience and observability

[Select Pro. Enable Simulate model timeout. Ask an API question.]

This is a deliberate resilience test, clearly labeled in the banner and response. The failed step produces a safe fallback and simulated handoff. An already committed action would be preserved. I can return to normal operation directly from the conversation.

[Click Return to normal. Open Prompt trace, Performance, and Tool events.]

The drawer shows system instructions, supplied context, tool results, and the final guardrail outcome. It does not expose hidden chain of thought. Performance includes total latency, first-answer latency, input and output tokens, retrieval details, and a configured cost estimate. Tool receipts and handoffs do not need a model call. Gemini is preferred, with one bounded OpenAI backup attempt for provider or key failures. Provider attempts are visible, use the same budget, and preserve all account and citation checks.

## 5:10–6:20 — Architecture and RAG choices

[Show the README architecture and relevant source files.]

React and TypeScript run on Vercel. Same-origin API rewrites reach a portable Fetch API backend running as a Worker. D1 stores conversation revisions and receipts. Qdrant filters documents by subscription tier before candidate selection.

The corpus has twenty-one authored chunks covering complete policy decisions and troubleshooting procedures. A small model classifier can map unfamiliar wording to a supported topic, but it cannot authorize actions. Topic expansion improves retrieval while the tier filter and evidence checks remain enforced. Normalized vectors use reproducible feature hashing, which is inexpensive but lexical rather than learned semantic embedding. A larger corpus would need learned embeddings and broader evaluation.

The backend buffers model prose until citation identifiers pass validation, then streams verified text. This increases time to first answer, while tool progress remains live. Citation membership is a basic gate, not proof that every claim is semantically entailed.

## 6:20–7:00 — Validation and handoff

[Show REVIEW.md, test results, and the public URL. End on a clean Pro conversation.]

The repository includes full source, an environment template, architecture trade-offs, Qdrant seeding, automated tests, and CI. The latest review passed one hundred ninety-nine tests, including real Qdrant integration, conversation context, and bounded provider failover. A real-service conversation check exercised API troubleshooting, team invitations, follow-up duration, and an unfamiliar sign-in description. The production build and dependency audit passed. OpenAI takeover after a Gemini key error was also verified. The review corrected unnecessary handoffs and checked every source ID in combined model citations.

The public link lets reviewers try the workflow directly. Intentional production boundaries are real authentication, tenant authorization, retention controls, semantic claim verification, and external payment or helpdesk execution. Those are outside the mock-tool assessment. This walkthrough demonstrates the working support flow and makes those boundaries explicit.
