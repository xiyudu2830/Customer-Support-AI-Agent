# Reference video transcript

Historical recording from December 1, 2026. Its narration describes the previous provider policy. The current implementation now supports bounded Gemini → OpenAI failover; use `TRANSCRIPT.md` and `FAILOVER.md` for a new recording. The original video and transcript are retained as recorded.

Edited screen capture with synthesized English narration. Physical spoken input and acoustic interruption were not recorded. Use TRANSCRIPT.md and WALKTHROUGH.md for the owner screen + webcam take.

## 00:00 — 01  SUPPORT DESK

This is Relay, a customer support agent with streaming chat and live browser voice. It handles policy questions and account requests while showing the evidence and tools behind each response. The public app uses Gemini, Qdrant Cloud, and durable session storage. Customer identities and account actions are simulated, so we can exercise the complete workflow without changing a real account.

## 00:30 — 02  GROUNDED CHAT AND POLICY EVIDENCE

Before answering, Relay checks identity, subscription, and contract status. It then retrieves documents for the verified subscription tier and checks whether there is enough policy evidence. Live status events come from the backend over a streamed HTTP response.

This Pro policy keeps the full decision together: payment within fourteen days, usage below one hundred API calls, an active contract, and verified identity. The sample payment is five days old with twelve calls. Asking about eligibility has not issued a refund. The source is visible, with its stable identifier and tier, so the answer can be checked.

## 01:22 — 03  SIMULATED ACTION AND IDEMPOTENCY

Now I explicitly request the simulated refund. Application code authorizes the action from verified state. The model cannot grant eligibility or invent a completed operation. The receipt is committed before the answer and includes a stable reference. Repeating the request returns the existing receipt in this session. It does not execute another refund.

## 01:50 — 04  VOICE INTERFACE - PHYSICAL INPUT PENDING

This reference shows the live voice interface connected to the microphone. The waveform reads actual microphone samples. A physical spoken question and acoustic interruption have not yet been recorded in this take. For your final recording, first ask: What is the status of that refund? Show the transcript and matching reference. Then ask about API integration. While Relay is speaking, say: Actually, where can I download my invoices? The expected behavior is that playback stops and the next question continues in the same session. The explicit Stop button is also available. HTTP interruption and transcript logic have automated coverage, but they are not substitutes for this microphone scene. Use the recording runbook to complete it with your own voice and webcam.

## 02:54 — 05  SCOPE AND CONTRACT GUARDRAILS

This question falls outside the support corpus. Relay prepares a simulated specialist handoff instead of inventing an answer. Scores are heuristics, not probabilities. Both retrieval adapters also require actual normalized term evidence, preventing a vector hash collision from passing an unrelated question.

Enterprise refunds follow a different rule: the signed agreement requires an account manager. Identity, contract status, tier restrictions, explicit intent, and sensitive-request rules are separate checks. A confident model response cannot bypass them. Notice that the customer name, company, initials, and plan all change together. Starting a new conversation keeps this selected customer but clears prior simulated action state. The handoff receipt clearly says that no external helpdesk ticket was sent. This separates a completed local workflow from an actual financial or helpdesk integration.

## 03:57 — 06  FAILURE RECOVERY AND OBSERVABILITY

This is a deliberate resilience test, clearly labeled in the banner and response. The failed step produces a safe fallback and simulated handoff. An already committed action would be preserved. I can return to normal operation directly from the conversation.

The drawer shows system instructions, supplied context, tool results, and the final guardrail outcome. It does not expose hidden chain of thought. Performance includes total latency, first-answer latency, input and output tokens, retrieval details, and a configured cost estimate. Tool receipts and handoffs do not need a model call. Gemini is preferred, with no automatic paid OpenAI fallback. The first performance panel shows zero model tokens because this was a simulated failure before generation. Next I return to normal and ask where invoices can be downloaded. That answer comes from the live Gemini provider, cites the billing policy, and reports measured input and output tokens. The zero dollar figure uses the configured Gemini free-tier rates; it does not certify the billing tier of the Google account. Notice that the successful answer and the earlier failed request remain together in one continuous session.

## 05:25 — 07  ARCHITECTURE AND RAG IMPLEMENTATION

React and TypeScript run on Vercel. Same-origin API rewrites reach a portable Fetch API backend running as a Worker. D1 stores conversation revisions and receipts. Qdrant filters documents by subscription tier before candidate selection.

The corpus has twelve authored chunks. Each holds a complete policy decision and its exceptions, so overlapping chunks would mostly duplicate evidence. Normalized vectors use reproducible feature hashing. This keeps the project inexpensive, but it is lexical retrieval rather than learned semantic embedding. The secondary term check and small regression set address observed failures; a larger corpus would need learned embeddings and broader evaluation.

The backend buffers model prose until citation identifiers pass validation, then streams verified text. This increases time to first answer, while tool progress remains live. Citation membership is a basic gate, not proof that every claim is semantically entailed.

## 06:30 — 08  VALIDATION AND FINAL RECORDING CHECKS

The repository includes full source, an environment template, architecture trade-offs, Qdrant seeding, automated tests, and CI. The review run passed ninety-eight tests, including real Qdrant integration. The production build and dependency audit passed. The review also fixed stale fallback traces, inconsistent customer labels, misleading simulation states, and a short-echo interruption case.

The public link lets reviewers try the workflow directly. Intentional production boundaries are real authentication, tenant authorization, retention controls, semantic claim verification, and external payment or helpdesk execution. Those are outside the mock-tool assessment. This walkthrough demonstrates the working support flow and makes those boundaries explicit. This is an edited reference recording with synthetic narration. Add your own webcam and the physical voice scene before submitting your final Loom.
