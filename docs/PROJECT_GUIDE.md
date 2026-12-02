# Relay project walkthrough

## What the product does

Relay is a customer support workspace for a fictional SaaS company. It handles billing, subscriptions, sign-in, team administration, usage, API and webhook troubleshooting, and data policies. It introduces its capabilities, asks focused follow-ups, retrieves evidence, and performs explicitly requested simulated refunds or renewal cancellation. A specialist handoff is reserved for requests requiring human authority or a safe failure path. See `CAPABILITIES.md` for natural-language examples and limitations.

The AI model generates explanations. Application code owns authorization. Customer records and action tools are intentionally mocked as required by the assignment; Gemini, Qdrant Cloud, the public deployment, and hosted session persistence are real integrations.

## Read the interface

| Area             | Purpose                                                        | Useful first action                                     |
| ---------------- | -------------------------------------------------------------- | ------------------------------------------------------- |
| Support desk     | One continuous conversation through chat and voice             | Check refund eligibility                                |
| Customer context | Current sample identity, verified tier, contract, and workflow | Compare Pro with Enterprise in Settings                 |
| Source chips     | Evidence used for a response                                   | Open the refund policy                                  |
| Action receipt   | Outcome, stable reference, and clear simulation boundary       | Copy the refund reference                               |
| Next steps       | Follow-up questions using the current session                  | Check request status                                    |
| Knowledge base   | Search the authored policy corpus                              | Search for invoices                                     |
| Session history  | Review the current conversation and export its server state    | Export JSON after a completed turn                      |
| Under the hood   | Prompt trace, tool events, latency, tokens, and cost estimate  | Inspect the latest completed answer                     |
| Settings         | Sample accounts, runtime details, optional service tests       | Keep service tests on Normal operation for ordinary use |

Starting a new conversation clears the visible conversation and starts independent fixture state. It retains the selected sample customer and turns off failure simulation. It does not delete previously stored D1 records or create a cross-session account ledger.

## Follow one request through the system

Try `Am I eligible for a refund on my plan?` with Alex Morgan / Pro.

1. React sends a session-cookie-authenticated POST to `/api/chat` with the text, mode, and a unique turn ID.
2. Vercel forwards `/api/*` to the Worker. The backend permits the exact configured frontend origin and reads the host-only session cookie.
3. D1 compare-and-swap reserves the session revision. A competing request receives `SESSION_BUSY`; the client only retries this confirmed pre-acceptance rejection.
4. Conversation routing handles greetings, capability questions, and clarification first. Unfamiliar descriptive wording can use one small model classification with a strict topic allowlist. Policy requests then call identity, subscription, and contract/payment tools. The sample payment is five days old with twelve API calls.
5. The verified tier becomes a Qdrant metadata filter. Pro requests can retrieve only Pro or all-plan documents.
6. Retrieval expands the identified support topic, ranks policy vectors, and requires actual normalized term evidence. A score below 0.390 asks for clarification. Clearly unrelated requests, explicit human requests, and sensitive operations retain specialist handoff paths.
7. The Pro policy allows a refund within fourteen days and below one hundred API calls, with verified identity and an active contract. Eligibility alone does not execute a refund.
8. Gemini generates a short answer from this context. The backend verifies citation IDs before releasing answer text. Tool events have already streamed while these checks ran.
9. The final answer and session revision are persisted. A `done` event updates the client with the canonical session.

Now say `Please issue my refund`. The same checks run, the simulated action is committed, and its receipt is returned without another model call. Repeat the request: the same session returns its existing receipt. Switch to voice and ask its status: the same server state supplies the reference.

## Understand voice and interruption

The browser supplies speech recognition, speech synthesis, and microphone capture. An AudioContext analyser drives the waveform from microphone samples. Interim recognition updates the transcript. A final utterance is submitted once through the same chat API.

New non-echo speech cancels playback and asks the server to interrupt the active turn. The client waits for the turn-specific acknowledgement before submitting the next question. Old background tasks cannot overwrite a newer session revision. Short partial echoes are held until there is enough transcript to distinguish new speech from playback.

This is browser STT/TTS around a streaming support API. It is not a model-native, full-duplex WebRTC audio service. Actual recognition latency and acoustic echo behavior depend on the browser, microphone, speakers, and room. Test them on the recording device. Headphones are recommended; the explicit Stop button is also available.

## Read the code in this order

| File                                                                      | What to inspect                                                                                                   |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `src/shared.ts`                                                           | Session, message, tool event, trace, and metric contracts                                                         |
| `src/client/main.tsx`                                                     | Session loading, conversation lifecycle, event rendering, receipts, and observability                             |
| `src/client/transport.ts`                                                 | Stream requests, bounded busy retries, explicit interruption handshake                                            |
| `src/client/useVoice.ts`                                                  | Microphone lifecycle, analyser, recognition, synthesis, and cancellation                                          |
| `src/client/voice-transcript.ts`                                          | Echo handling, spoken stop commands, final-utterance deduplication                                                |
| `src/client/workflow.ts`                                                  | Five customer-facing stages derived from detailed server events                                                   |
| `src/server/app.ts`                                                       | Request validation, cookie session, origin checks, SSE, persistence, and concurrency                              |
| `src/server/agent.ts`                                                     | Ordered tools, intent rules, eligibility, retrieval threshold, action commit, and handoff                         |
| `src/server/conversation.ts`                                              | Conversation routes, topic catalog, bounded classification prompt, follow-up context, and specialist reasons      |
| `src/server/policies.ts`                                                  | Twenty-one complete support chunks, normalization, feature hashing, and local retrieval                           |
| `src/server/retrieval.ts`                                                 | Qdrant HTTP query, tier filtering, and secondary lexical evidence check                                           |
| `src/server/model.ts`, `openai.ts`, `gemini.ts`, and `provider-errors.ts` | Bounded failover, provider streaming, error classification, completion checks, usage accounting, and cancellation |
| `src/server/budget.ts` and `store.ts`                                     | Lifetime model-attempt cap and durable session compare-and-swap                                                   |
| `src/server/worker.ts`                                                    | Hosted entrypoint and security headers                                                                            |
| `scripts/` and `.github/workflows/`                                       | Local runtime, seeding, real-service verification, smoke checks, and CI                                           |

## Common situations

| Situation                            | Meaning                                                      | Next step                                                                             |
| ------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Service test active banner           | A deliberately selected failure affects upcoming requests    | Click Return to normal                                                                |
| Enterprise refund handoff            | The contract requires an account manager                     | Explain the tier rule; do not promise an automatic refund                             |
| Expired or unverified sample account | A deterministic gate blocked the operation                   | Select the intended sample customer in Settings                                       |
| Clarification question               | The wording or retrieved evidence is insufficient            | Describe the task, error, or relevant setting; no unsolicited ticket was created      |
| Model rate limit                     | The preferred provider rejected a request                    | Gemini can fail over once to the configured OpenAI backup; if both fail, retry later  |
| Model budget exhausted               | The persistent attempt cap was reached                       | The owner must deliberately change the backend limit; session reset does not reset it |
| Connection unavailable               | The session or service metadata could not be loaded          | Retry connection; input stays disabled until ready                                    |
| Voice unavailable                    | Browser support, microphone access, or speech service failed | Use Chrome/Edge on HTTPS, check microphone access, and keep chat available            |

## Run and verify

```bash
npm ci
cp .env.example .env # Only if .env does not already exist
npm run dev
npm test
npm run build
npm audit --audit-level=high
npm run smoke -- https://relay-support-workspace.vercel.app gemini
```

Keep keys server-side. Local and hosted environment settings are separate. `npm run verify:services` makes one actual model request; ordinary unit tests use provider mocks. The real Qdrant integration test needs `QDRANT_TEST_URL` and, for Cloud, `QDRANT_TEST_API_KEY`; it creates and removes only an isolated test collection.

For the current Gemini → OpenAI policy, see `FAILOVER.md`. `npm run verify:failover` verifies a real backup call with an invalid primary key confined to that local request. Model attempts, including fallback, share the hosted cap; failure simulations remain free of model calls.

Read `REVIEW.md` for the requirement-to-evidence mapping, `TRANSCRIPT.md` for the spoken presentation, and `WALKTHROUGH.md` for the recording sequence.
