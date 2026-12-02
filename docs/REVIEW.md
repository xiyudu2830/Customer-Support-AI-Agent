# Acceptance and code review

Review records for December 1–2, 2026. This is an evidence record, not a claim of defect-free software. The assignment explicitly permits mocked account tools; the UI retains that boundary while the model, vector database, streaming API, and hosted persistence use real services.

## Conversation completion review — December 2, 2026

The observed `What can you do for me?` handoff was a routing defect, not a lack of model access. Conversation, clarification, grounded answers, actions, and handoffs now have distinct outcomes. See `CAPABILITIES.md` for the supported scope and executable-versus-guided boundary.

- Capability discovery, agent explanation, greetings, and simple clarification bypass policy retrieval and model generation. Low evidence asks for details rather than generating a ticket. Clear outside requests, actual sensitive operations, explicit human requests, and safe failure paths retain handoffs.
- The corpus now has 21 complete support units, including team invitations/roles, usage, API errors, webhooks, failed payments, sign-in recovery, and profile settings. Qdrant Cloud was re-seeded with the updated corpus and normalization.
- Unfamiliar descriptions can use a single allowlisted topic classification capped at 64 output tokens. It cannot authorize an action. Routing and answering share failover, interruption, the existing lifetime cap, and accumulated usage/pricing. A successful OpenAI routing backup is reused for the answer in the same turn.
- Follow-ups retain the immediate topic; bare confirmations cannot revive a stale or interrupted request. Public recovery guidance remains available to unverified fixtures, while private details and mutations retain gates. Informational Enterprise refund/deletion questions no longer create unsolicited tickets.
- The live conversation check passed discovery, self-explanation, an API clarification → 401 answer, team invitation → 72-hour follow-up, and an unfamiliar sign-in description. Completed calls reported 4,799 input / 484 output tokens at the configured $0 Gemini estimate; this does not establish the provider billing tier.
- The first live interpretation test exposed website sign-in being confused with API authentication. The routing instructions were corrected, and the complete real-service conversation check passed afterward. Model interpretation remains evaluated behavior, not a guarantee for every paraphrase.
- The public conversation check also passed through Vercel with 4,859 input / 490 output tokens and the configured $0 Gemini estimate. The frontend served the reviewed `index-C0vU-vif.js` asset, and [the conversation release CI passed](https://github.com/xiyudu2830/Customer-Support-AI-Agent/actions/runs/46941909806).
- The separate public refund smoke exposed an invented `[profile]` citation and missing payment/usage facts in the model context. The guard correctly rejected the prose. The fix supplies the actual contract-tool result as `accountChecks`, uses those same facts for authorization, and explicitly restricts citation labels to policy IDs. One real corrected refund answer passed with 763 input / 144 output tokens and used the already-known five-day payment age and twelve calls instead of asking again. The follow-up backend deployment and public recheck are reported at handoff.
- Combined citations such as `[team-members, workspace-roles]` now validate every ID. A fabricated ID inside a combined citation is rejected before answer deltas; code subscripts and Markdown link labels are excluded from citation parsing.
- Final regression suite: **199 passed, 0 skipped**, across 16 files, including an isolated real Qdrant Cloud collection. Strict TypeScript and the production build passed. Public rollout and CI results are reported in the delivery message.

The December 1 reference recording is historical. The current walkthrough/transcript describe the broader conversation behavior. Physical voice and acoustic interruption still require the recording-device rehearsal described below.

This round's native UI inspection could not complete because Chrome control timed out. Public API behavior, exact production asset identity, compilation, and CI are verified independently; no new full visual or physical-audio pass is claimed.

## Final failover review — December 2, 2026

The owner requested Gemini → OpenAI automatic failover. The previous no-paid-backup policy is superseded by `FAILOVER.md`. The hosted environment now includes the OpenAI backup as a server secret, with the existing 100-attempt cap and 400-token output ceiling unchanged.

- **134 tests passed, 0 skipped**, across 13 files, including the real Qdrant Cloud integration. Strict TypeScript, the production React/Worker build, and dependency audit passed with zero reported vulnerabilities.
- A single real failover check used an invalid Gemini key only in process memory. Gemini returned a configuration failure and OpenAI `gpt-4.1-mini` completed a cited answer with **194 input / 27 output tokens**, approximately **$0.0001208** at configured rates. Production Gemini credentials were not invalidated.
- Reviewed both adapters, shared error classification, per-attempt budget reservations, callback cancellation, partial-text isolation, caller interruption, response/citation rejection, fallback simulation boundaries, SSE progress, and session persistence.
- Regression coverage includes key/configuration errors, quota/server/network/timeout failures, streamed service-error frames, missing/disabled backup, both-provider failure, budget exhaustion before backup, cancellation between attempts and during output, correct OpenAI prices, and final trace/metric attribution.
- Failed-attempt usage is explicitly marked incomplete; reported completed-response tokens and costs are not presented as a full bill when the primary failed without usage.
- Service diagnostics now name the actual answering model. Current setup and presentation documents describe automatic failover. The December 1 reference video/transcript remain historical and are labeled accordingly.

No unresolved issue was found in the reviewed failover paths. This is bounded evidence, not a guarantee of defect-free software. Physical microphone transcription, audible playback, and acoustic barge-in retain the owner-device verification boundary described below.

## Deliverables 1 and 2

| Requirement                                    | Implementation and evidence                                                                                         | Status                                                                               |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Full source repository                         | React client, Fetch API backend, Node adapters, migrations, scripts, tests, CI, hosting configuration               | Implemented; latest owner GitHub push must include the review commits                |
| Environment template                           | `.env.example` covers providers, vector store, limits, pricing, and frontend origins; actual `.env` is ignored      | Verified in tracked source scan                                                      |
| Architecture and trade-offs                    | README diagram, chunking rationale, `DECISIONS.md`, and `PROJECT_GUIDE.md`                                          | Documented                                                                           |
| Public working URL                             | https://relay-support-workspace.vercel.app; same-origin API proxy to the Worker                                     | Updated public release verified against the production asset and complete smoke flow |
| Streaming chat and live tool status            | POST SSE events for steps, sources, answer deltas, traces, actions, metrics, and completion                         | Automated API tests and public smoke coverage                                        |
| Voice toggle, waveform, transcript             | Browser STT/TTS, actual microphone analyser, interim transcript, shared session                                     | Implemented; physical microphone and acoustic interruption require device rehearsal  |
| Interruption and state continuity              | Turn-specific server acknowledgement, bounded busy retries, stale-revision protection, persistent receipts          | Automated API/transport/transcript tests; public HTTP smoke                          |
| Collapsible observability                      | Prompt context, final guardrail verdict, tool outputs/timing, first-answer and total latency, tokens, cost estimate | Implemented; fallback trace inspected in browser                                     |
| Vector database over support policies          | Qdrant Cloud, 21 complete support chunks, 384-dimensional normalized feature-hash vectors, tier filter              | Real integration tests query Starter, Pro, and Enterprise                            |
| Grounding and escalation                       | Score threshold 0.390, normalized lexical evidence, citation-ID membership, identity/contract/tier checks           | Labeled regression set, provider tests, and orchestration tests                      |
| At least three chained mock tools              | Identity → subscription → contract/payment → retrieval/verification → simulated action or handoff                   | Ordered-step behavioral tests and streamed tool outputs                              |
| Timeout, rate-limit, and tool failure fallback | Explicit test scenarios, safe handoff, provider error handling, preserved action receipts                           | Behavioral/provider tests; labeled timeout flow inspected in browser                 |
| Chat/voice memory                              | Same server-owned cookie session, hosted D1 revision checks and action receipts                                     | SQL-contract tests and public session-restoration smoke                              |

## Review scope

Reviewed all application modules under `src/client` and `src/server`, shared event types, all test files, Node runtime/build/seed/smoke/service scripts, SQL migrations, Vite and Vercel configuration, CI, environment exclusions, and repository documentation. This included control-flow inspection, targeted regressions, production compilation, a full real-Qdrant suite, dependency audit, and native browser review. It was not a penetration test, a broad semantic-answer evaluation, or a physical audio certification.

## Findings corrected

| Finding                                                                                   | Correction                                                                                           | Verification                                                                                                  |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Fallback trace could retain a prior successful grounding verdict                          | Publish the final verdict and tools without rewriting the exact generation context                   | Regression tests and browser trace inspection                                                                 |
| Simulation looked like a real upstream outage                                             | Persist a scenario marker; label the response; show a persistent banner and Return to normal control | Behavioral tests and browser timeout/recovery flow                                                            |
| Sidebar/customer controls could show inconsistent identities after switching or reloading | Derive labels and avatars from the canonical session; restore the selected fixture; serialize resets | Type checks and Enterprise switch/reload/reset browser check                                                  |
| Detailed server steps produced a mismatched five-stage progress counter                   | Derive a consistent five-stage workflow; stop running indicators after interruption                  | Four workflow lifecycle tests                                                                                 |
| Short partial speaker echo could interrupt TTS before echo detection                      | Delay interruption on matching short interim words without discarding a divergent new question       | Two added transcript regressions                                                                              |
| Hash collision grounded an unrelated quantum-physics question in billing                  | Require normalized lexical overlap in both retrieval adapters                                        | Twelve labeled questions, high-score collision mock, no-model-call handoff regression, and real Qdrant checks |
| Low-score candidates could appear as citations despite abstention                         | Exclude candidates below the grounding threshold from prompt context and citation chips              | No-model-call collision regression; full 98-test suite rerun                                                  |
| Rejected model frames could leave an upstream body unconsumed                             | Cancel reader before releasing it                                                                    | Gemini/OpenAI stream-cancellation regressions                                                                 |
| Streaming scroll could move the whole page and pull readers from earlier messages         | Scroll only the conversation container and respect reader position                                   | Browser-derived correction and strict compilation                                                             |
| Modal keyboard focus could leave the active dialog                                        | Contain Tab navigation and restore focus on close                                                    | Strict compilation; device keyboard rehearsal remains recommended                                             |
| Loading failure had no dedicated recovery path                                            | Explicit connection states, disabled input until ready, retry control                                | Strict compilation and reviewed request flow                                                                  |

## Verification results for this review

- **98 tests passed, 0 skipped**, across 11 files. Real Qdrant Cloud used an isolated temporary collection, including all three tiers and the hash-collision question. The test removes that collection in cleanup.
- Strict TypeScript and the React/Worker production build passed.
- `npm audit --audit-level=high` reported zero vulnerabilities at review time.
- The tracked-source scan found no `.env`, no matching API-key patterns, and no Chinese text in application/test/documentation files. This is a bounded scan, not a general secret-detection guarantee.
- Native browser review confirmed Enterprise identity consistency after switching, reload, and new conversation; visible failure simulation; one-click normal-mode recovery; and the corrected fallback trace.
- No actual OpenAI requests were made for this review. Provider tests use mocks. Real deployment smoke checks use Gemini only.
- The owner pushed review release `32dd11a`; [GitHub CI passed](https://github.com/xiyudu2830/Customer-Support-AI-Agent/actions/runs/46790242697). Its anonymous public frontend returned the exact reviewed production HTML and asset filename.
- The public proxy smoke passed grounding, simulated refund, voice-mode receipt recall, idempotency, out-of-scope handoff, D1 restoration, and HTTP stream interruption/continuation. Completed responses reported 1,401 input and 83 output tokens at the configured $0 Gemini estimate. This estimate does not establish the provider billing tier.
- Additional public checks passed the quantum-physics collision case and all three failure scenarios with zero model input tokens. Simulated failures carried their scenario label and a final fallback trace.
- The reference take successfully initialized the production microphone and displayed the analyser waveform. The owner did not provide spoken input during this take, so live transcription, audible playback, and acoustic barge-in remain unverified on that device. They are explicitly marked pending in the reference video.

## Intentional boundaries and outstanding manual evidence

The action tools, identities, and handoff tickets are simulations. They do not authenticate real customers, issue payments, send email, or create external helpdesk tickets. Session reset is not record deletion. The lifetime model-attempt cap remains 100 by default, shared across hosted sessions and providers; failed attempts count.

Feature hashing is lexical, and the term guard can reject valid paraphrases. The small regression set is not a broad retrieval benchmark. Citation membership does not prove claim entailment. Browser recognition and acoustic interruption must be verified on the actual recording device; HTTP and transcript tests do not substitute for that scene.

The final submission needs the last follow-up source/documentation push and a 5–8-minute screen + owner-webcam Loom recording with the physical voice scene. The reviewed frontend rollout is verified. See `WALKTHROUGH.md` and `TRANSCRIPT.md` for the recording sequence; `REFERENCE_TRANSCRIPT.md` matches the edited reference video's synthesized narration. The reference is not the completed owner Loom.
