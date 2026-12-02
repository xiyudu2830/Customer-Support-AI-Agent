# Verification record

The release is verified with strict TypeScript, behavioral tests, API tests, a production build, dependency audit, and manual browser checks. Exact results are updated before delivery.

## Current work — December 1, 2026

- The backend hostname was renamed to https://relay-support.coytang3.chatgpt.site, removing the personal name. Removing the hosting suffix requires the separate public frontend deployment or a custom domain.
- A Vercel frontend configuration is prepared with a same-origin API rewrite and no API caching. Publication and browser-level proxy verification await the owner's Vercel account connection. Exact trusted-origin and host-only session-cookie behavior are covered by four new API tests.

- Automated suite against Qdrant Cloud: **72 passed, 0 skipped**. The integration test created an isolated collection, indexed and queried the actual policy corpus, verified tier filtering, and removed the test collection.
- New behavioral coverage includes speech echo suppression across playback boundaries, one submission per final utterance, spoken Stop commands, safe retries after `SESSION_BUSY`, cancellation of queued retries, incomplete provider-stream rejection, measured zero token counts, and action-specific receipt recall.
- A server abort test verifies that the session lease releases before the next voice-mode request is accepted. Transcript tests exercise control logic, not a physical microphone or acoustic echo cancellation.
- Qdrant Cloud is configured and the dedicated `relay_policies` collection contains all 12 chunks. Real queries retrieved the correct refund policy for Starter, Pro, and Enterprise.
- Gemini Flash-Lite generation and streaming were verified with the supplied key. The streaming check reported 200 input and 24 output tokens with a valid policy citation. Gemini is the preferred hosted provider, and the hosted OpenAI secret is removed.
- The public interruption and continuation smoke check passed after adding the explicit interruption handshake. Physical microphone and acoustic barge-in still need owner testing.
- Final hosted smoke check reported `live`, `gemini`, `gemini-3.5-flash-lite`, `qdrant`, and durable D1 storage. Grounding, simulated refund, action recall, idempotency, out-of-scope handoff, persistence, and explicit interruption with voice-mode continuation all passed. The completed responses reported 1,395 input and 76 output model tokens, with a $0 estimate under the configured Gemini free-tier rates. This estimate does not establish the Google project's billing tier.
- After API credits were added, a real model request completed successfully with 202 input and 34 output tokens. The optional OpenAI model was verified as `gpt-4.1-mini` before switching the hosted preference to Gemini. Both providers share a 400-token output ceiling and a 100-attempt lifetime limit.
- GitHub publication of `aada1fb` succeeded and its CI run passed: https://github.com/xiyudu2830/Customer-Support-AI-Agent/actions/runs/46750999508. Subsequent interruption and spending-limit fixes require a follow-up owner push.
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
