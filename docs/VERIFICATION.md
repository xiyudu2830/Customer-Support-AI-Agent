# Verification record

The release is verified with strict TypeScript, behavioral tests, API tests, a production build, dependency audit, and manual browser checks. Exact results are updated before delivery.

## Current release — November 26, 2026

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
