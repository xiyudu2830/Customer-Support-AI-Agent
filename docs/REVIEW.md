# Acceptance and code review

Reviewed December 1, 2026. This is an evidence record, not a claim of defect-free software. The assignment explicitly permits mocked account tools; the UI retains that boundary while the model, vector database, streaming API, and hosted persistence use real services.

## Deliverables 1 and 2

| Requirement | Implementation and evidence | Status |
| --- | --- | --- |
| Full source repository | React client, Fetch API backend, Node adapters, migrations, scripts, tests, CI, hosting configuration | Implemented; latest owner GitHub push must include the review commits |
| Environment template | `.env.example` covers providers, vector store, limits, pricing, and frontend origins; actual `.env` is ignored | Verified in tracked source scan |
| Architecture and trade-offs | README diagram, chunking rationale, `DECISIONS.md`, and `PROJECT_GUIDE.md` | Documented |
| Public working URL | https://relay-support-workspace.vercel.app; same-origin API proxy to the Worker | Existing public deployment verified; updated release requires the owner push and rollout verification |
| Streaming chat and live tool status | POST SSE events for steps, sources, answer deltas, traces, actions, metrics, and completion | Automated API tests and public smoke coverage |
| Voice toggle, waveform, transcript | Browser STT/TTS, actual microphone analyser, interim transcript, shared session | Implemented; physical microphone and acoustic interruption require device rehearsal |
| Interruption and state continuity | Turn-specific server acknowledgement, bounded busy retries, stale-revision protection, persistent receipts | Automated API/transport/transcript tests; public HTTP smoke |
| Collapsible observability | Prompt context, final guardrail verdict, tool outputs/timing, first-answer and total latency, tokens, cost estimate | Implemented; fallback trace inspected in browser |
| Vector database over support policies | Qdrant Cloud, 12 complete policy chunks, 384-dimensional normalized feature-hash vectors, tier filter | Real integration tests query Starter, Pro, and Enterprise |
| Grounding and escalation | Score threshold 0.390, normalized lexical evidence, citation-ID membership, identity/contract/tier checks | Labeled regression set, provider tests, and orchestration tests |
| At least three chained mock tools | Identity → subscription → contract/payment → retrieval/verification → simulated action or handoff | Ordered-step behavioral tests and streamed tool outputs |
| Timeout, rate-limit, and tool failure fallback | Explicit test scenarios, safe handoff, provider error handling, preserved action receipts | Behavioral/provider tests; labeled timeout flow inspected in browser |
| Chat/voice memory | Same server-owned cookie session, hosted D1 revision checks and action receipts | SQL-contract tests and public session-restoration smoke |

## Review scope

Reviewed all application modules under `src/client` and `src/server`, shared event types, all test files, Node runtime/build/seed/smoke/service scripts, SQL migrations, Vite and Vercel configuration, CI, environment exclusions, and repository documentation. This included control-flow inspection, targeted regressions, production compilation, a full real-Qdrant suite, dependency audit, and native browser review. It was not a penetration test, a broad semantic-answer evaluation, or a physical audio certification.

## Findings corrected

| Finding | Correction | Verification |
| --- | --- | --- |
| Fallback trace could retain a prior successful grounding verdict | Publish the final verdict and tools without rewriting the exact generation context | Regression tests and browser trace inspection |
| Simulation looked like a real upstream outage | Persist a scenario marker; label the response; show a persistent banner and Return to normal control | Behavioral tests and browser timeout/recovery flow |
| Sidebar/customer controls could show inconsistent identities after switching or reloading | Derive labels and avatars from the canonical session; restore the selected fixture; serialize resets | Type checks and Enterprise switch/reload/reset browser check |
| Detailed server steps produced a mismatched five-stage progress counter | Derive a consistent five-stage workflow; stop running indicators after interruption | Four workflow lifecycle tests |
| Short partial speaker echo could interrupt TTS before echo detection | Delay interruption on matching short interim words without discarding a divergent new question | Two added transcript regressions |
| Hash collision grounded an unrelated quantum-physics question in billing | Require normalized lexical overlap in both retrieval adapters | Twelve labeled questions, high-score collision mock, no-model-call handoff regression, and real Qdrant checks |
| Rejected model frames could leave an upstream body unconsumed | Cancel reader before releasing it | Gemini/OpenAI stream-cancellation regressions |
| Streaming scroll could move the whole page and pull readers from earlier messages | Scroll only the conversation container and respect reader position | Browser-derived correction and strict compilation |
| Modal keyboard focus could leave the active dialog | Contain Tab navigation and restore focus on close | Strict compilation; device keyboard rehearsal remains recommended |
| Loading failure had no dedicated recovery path | Explicit connection states, disabled input until ready, retry control | Strict compilation and reviewed request flow |

## Verification results for this review

- **98 tests passed, 0 skipped**, across 11 files. Real Qdrant Cloud used an isolated temporary collection, including all three tiers and the hash-collision question. The test removes that collection in cleanup.
- Strict TypeScript and the React/Worker production build passed.
- `npm audit --audit-level=high` reported zero vulnerabilities at review time.
- The tracked-source scan found no `.env`, no matching API-key patterns, and no Chinese text in application/test/documentation files. This is a bounded scan, not a general secret-detection guarantee.
- Native browser review confirmed Enterprise identity consistency after switching, reload, and new conversation; visible failure simulation; one-click normal-mode recovery; and the corrected fallback trace.
- No actual OpenAI requests were made for this review. Provider tests use mocks. Real deployment smoke checks use Gemini only.

## Intentional boundaries and outstanding manual evidence

The action tools, identities, and handoff tickets are simulations. They do not authenticate real customers, issue payments, send email, or create external helpdesk tickets. Session reset is not record deletion. The lifetime model-attempt cap remains 100 by default, shared across hosted sessions and providers; failed attempts count.

Feature hashing is lexical, and the term guard can reject valid paraphrases. The small regression set is not a broad retrieval benchmark. Citation membership does not prove claim entailment. Browser recognition and acoustic interruption must be verified on the actual recording device; HTTP and transcript tests do not substitute for that scene.

The final submission needs the owner-pushed release, a verified public frontend rollout, and a 5–8-minute screen + owner-webcam Loom recording. See `WALKTHROUGH.md` and `TRANSCRIPT.md` for the exact recording sequence and narration. A reference recording must be identified as a reference, not misrepresented as the completed owner Loom.
