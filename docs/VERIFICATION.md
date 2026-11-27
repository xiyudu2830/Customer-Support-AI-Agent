# Verification record

The release is verified with strict TypeScript, behavioral tests, API tests, a production build, dependency audit, and manual browser checks. Exact results are updated before delivery.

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
