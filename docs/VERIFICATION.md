# Verification record

The release is verified with strict TypeScript, behavioral tests, API tests, a production build, dependency audit, and manual browser checks. Exact results are updated before delivery.

## Conversation completion review — December 2, 2026

- **199 passed, 0 skipped**, across 16 test files, including real Qdrant Cloud integration. Strict TypeScript and the production build passed.
- Qdrant's existing `relay_policies` collection was re-seeded with 21 support chunks and the updated stop-word normalization.
- The real-service conversation smoke passed on the isolated production preview: capabilities, AI explanation, clarification, 401 troubleshooting, team invitations, invitation expiry follow-up, unfamiliar sign-in phrasing, and restored topic context. Measured completed usage was 4,799 input / 484 output tokens, with a $0 estimate at configured Gemini rates and no incomplete failed usage in the passing run.
- The initial sign-in paraphrase run exposed an API-versus-website classification error. The prompt was corrected and the complete check passed afterward. This is a focused evaluation, not a broad semantic accuracy score.
- Added regressions cover stale confirmations, topic changes, interrupted proposals, public guidance for unverified/expired fixtures, specialist authority, interpretation outages/invalid output, shared failover pricing, backup reuse, and combined citation IDs.
- The public conversation smoke passed with 4,859 input / 490 output tokens, no incomplete failed usage, and the configured $0 Gemini estimate. Vercel served `index-C0vU-vif.js`; conversation release CI passed at https://github.com/xiyudu2830/Customer-Support-AI-Agent/actions/runs/46941909806.
- A separate public refund check found an invented `[profile]` citation and an incomplete account-fact prompt. The strict guard prevented release of that prose. The correction adds contract/payment/usage tool facts to `accountChecks` and restricts citations to actual policy IDs. A real corrected refund response passed with 763 input / 144 output tokens; public follow-up results are reported at handoff.
- Current native visual inspection was limited by Chrome control timeout. No new physical voice or full visual QA pass is claimed.
- Run `npm run smoke:conversation -- <origin>` for the new live conversation check; it makes actual provider calls when configured. Public rollout and CI outcomes are reported at handoff.

## Final failover review — December 2, 2026

- Gemini remains preferred; a configured OpenAI backup is attempted once on eligible provider/key failures. Safety/citation failures, deliberate simulations, user cancellation, and shared budget exhaustion do not trigger a paid backup. See `FAILOVER.md`.
- Final suite: **134 passed, 0 skipped**, including real Qdrant Cloud integration. Strict TypeScript, production build, and dependency audit passed; audit reported zero vulnerabilities.
- Real failover verification passed with an intentionally invalid in-memory Gemini key and a successful `gpt-4.1-mini` response: 194 input / 27 output tokens, approximately $0.0001208 at configured rates. Local and hosted primary credentials were unchanged.
- The OpenAI key is stored as a hosted server secret. Environment revision 5 preserves the primary Gemini preference and existing shared attempt/output limits. The saved backend release activates this revision; public deployment results are reported at handoff.
- The December 1 reference recording is retained as a historical rehearsal aid. The current transcript and setup guide reflect the updated provider policy. Physical audio verification remains pending owner rehearsal.

## Current work — December 1, 2026

- Product and code review: 98 tests passed with 0 skipped, including real Qdrant Cloud checks for all three tiers, labeled retrieval regressions, transcript boundaries, and provider stream cancellation. Production build and dependency audit passed. See `REVIEW.md` for corrected findings and the acceptance matrix.
- The owner pushed review release `32dd11a`; CI passed at https://github.com/xiyudu2830/Customer-Support-AI-Agent/actions/runs/46790242697. The anonymous Vercel frontend matched the reviewed production build. Updated public smoke checks passed with Gemini, Qdrant, and D1; completed answers reported 1,401 input and 83 output tokens. Extra collision/failure checks used zero model input tokens.
- An edited reference screen recording was captured from the public app and repository, with English synthesized narration, subtitles, and chapters. It is a rehearsal aid. Microphone initialization and the analyser UI were observed, but the owner supplied no spoken input during the take; acoustic interruption and the final owner-webcam Loom remain pending.

- Public frontend: https://relay-support-workspace.vercel.app. The Vercel production UI loads at the project-focused address, without a personal name or the previous hosting suffix. The existing Worker remains at https://relay-support.coytang3.chatgpt.site and is reached through a same-origin `/api/*` proxy.
- The backend production origin allowlist is configured and deployed at environment revision 4. Initial rollout requests intermittently reached the previous configuration and returned 403; subsequent model-free probes and the full smoke check passed. API caching remains disabled. Exact trusted-origin and host-only session-cookie behavior are covered by four API tests.
- The full smoke check through the Vercel production URL passed: grounded policy, simulated refund, voice-mode action recall, idempotency, out-of-scope handoff, session restoration, and HTTP stream interruption with voice-mode continuation. The deployment reported `live`, `gemini`, `gemini-3.5-flash-lite`, `qdrant`, and durable D1 storage. Completed responses reported 1,397 input and 112 output model tokens, with a $0 estimate at the configured Gemini rates. This does not establish the Google project's billing tier or verify physical microphone capture and acoustic interruption.
- The owner pushed implementation commit `d6a7077` to GitHub `main`, and Vercel imported the repository successfully. The later URL documentation and this verification record are separate commits for the next owner push.
- The latest suite after the origin allowlist change passed **75 tests, with 1 real-Qdrant integration test skipped** because its test endpoint was not set for that run. The real-Qdrant run below predates the origin-only change; retrieval code was unchanged. The production build also passed.

- Automated suite against Qdrant Cloud: **72 passed, 0 skipped**. The integration test created an isolated collection, indexed and queried the actual policy corpus, verified tier filtering, and removed the test collection.
- New behavioral coverage includes speech echo suppression across playback boundaries, one submission per final utterance, spoken Stop commands, safe retries after `SESSION_BUSY`, cancellation of queued retries, incomplete provider-stream rejection, measured zero token counts, and action-specific receipt recall.
- A server abort test verifies that the session lease releases before the next voice-mode request is accepted. Transcript tests exercise control logic, not a physical microphone or acoustic echo cancellation.
- Qdrant Cloud is configured and the dedicated `relay_policies` collection contains all 12 chunks. Real queries retrieved the correct refund policy for Starter, Pro, and Enterprise.
- Gemini Flash-Lite generation and streaming were verified with the supplied key. The streaming check reported 200 input and 24 output tokens with a valid policy citation. Gemini is the preferred hosted provider, and the hosted OpenAI secret is removed.
- The public interruption and continuation smoke check passed after adding the explicit interruption handshake. Physical microphone and acoustic barge-in still need owner testing.
- Final hosted smoke check reported `live`, `gemini`, `gemini-3.5-flash-lite`, `qdrant`, and durable D1 storage. Grounding, simulated refund, action recall, idempotency, out-of-scope handoff, persistence, and explicit interruption with voice-mode continuation all passed. The completed responses reported 1,395 input and 76 output model tokens, with a $0 estimate under the configured Gemini free-tier rates. This estimate does not establish the Google project's billing tier.
- After API credits were added, a real model request completed successfully with 202 input and 34 output tokens. The optional OpenAI model was verified as `gpt-4.1-mini` before switching the hosted preference to Gemini. Both providers share a 400-token output ceiling and a 100-attempt lifetime limit.
- GitHub publication of `aada1fb` succeeded and its CI run passed: https://github.com/xiyudu2830/Customer-Support-AI-Agent/actions/runs/46750999508. The subsequent interruption, spending-limit, and Vercel configuration changes were included in the owner's push through `d6a7077`; the latest GitHub CI result has not been rechecked.
- Public interruption testing exposed a session lease left behind after disconnect. The flow now includes an explicit turn-specific interruption acknowledgement, stale-task revision protection, and Worker background cleanup. A regression test verifies that a still-running old task cannot overwrite the following voice turn.
- Strict TypeScript and the production build passed; dependency audit reported zero vulnerabilities.
- The real-Qdrant test now accepts an optional test API key and creates the tier payload index required for filtered collection queries.
- Added `verify:services` for configured external services and `smoke` for the actual HTTP deployment. These commands do not print secrets.

## Previous release — November 26, 2026

- Automated suite: **41 passed, 1 skipped**. The skipped test requires a running real Qdrant instance.
- Strict TypeScript and the production Worker/React build: passed.
- Dependency audit: **0 vulnerabilities** reported at handoff.
- Public deployment: https://relay-support-agent-xiyudu.coytang3.chatgpt.site
- Hosted health endpoint: `ok`; session storage reports `D1 · durable`.
- Browser verification: the production UI loads; refund policy chat displays server step events and the Pro policy answer.
- Final online smoke test covers policy retrieval, simulated refund, voice-mode action recall, retry idempotency, out-of-scope handoff, and D1 session restoration. Voice mode in this HTTP test verifies shared session behavior, not physical microphone or playback.
- The live smoke check identified a status-question phrasing bug. The renderer was corrected and a regression test added before the final release.
- GitHub publication remains pending: the configured SSH remote rejects the available key, and HTTPS credentials are invalid. Source is committed locally and synchronized to the Site source mirror.
- Real model calls are intentionally unverified until the owner supplies an API key. Qdrant is configured and contract-tested; Docker Desktop did not start on the development machine.
- Microphone capture, acoustic barge-in, and the screen + webcam Loom recording remain manual owner checks.

## Automated scope

- Tool order and live event emission.
- Tier isolation and policy-specific refund windows.
- Explicit action intent; informational and negated requests do not execute.
- Idempotent simulated action references.
- Context carried from a chat turn to a voice turn.
- Out-of-scope handoff, expired contract, unverified identity, and enterprise restrictions.
- Supplemental prompt-override detection.
- Timeout, rate-limit, tool-failure, and configured database failure behavior.
- Early action persistence before answer failure.
- Abort before tool execution.
- Vector dimensions, normalization, in-scope retrieval, and Qdrant REST request filtering.
- HttpOnly session restoration, forged-session rejection, origin checks, payload size validation, streamed events, and concurrent-turn exclusion.

## Manual checks

Physical microphone capture, browser vendor speech recognition, audio playback, and acoustic barge-in require a compatible recording device and explicit microphone permission. These cannot be substituted with mocked speech tests. See the walkthrough rehearsal steps.

The Qdrant REST contract is tested with a mock service. A real Qdrant integration run is recorded separately if the local Docker service is available. A contract test is not claimed as a live database test.

Real OpenAI generation and provider usage require an API key supplied by the owner. The submitted no-key mode remains clearly labeled. No credentials are bundled.
