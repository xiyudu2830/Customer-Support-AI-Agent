# Gemini to OpenAI failover

The preferred provider is Gemini. A recoverable provider or key failure can trigger exactly one OpenAI attempt. The deployed preference remains `AI_PROVIDER=gemini`; `AI_PROVIDER=openai` selects OpenAI directly. Both providers use the same verified support context and retain application-side account authorization and post-generation citation checks.

## Failure policy

| Condition                                                                 | Behavior                                                         |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Explicit Gemini preference with a missing key                             | Skip Gemini and try a configured OpenAI backup                   |
| Gemini key/configuration error, including HTTP 400/401/402/403/404        | Try OpenAI once; do not repeatedly retry the broken primary      |
| Gemini 429, timeout, network failure, 5xx, or incomplete transport stream | Discard partial text and try OpenAI once                         |
| A Gemini service-error frame inside an SSE response                       | Classify the sanitized error code and try the backup             |
| User interruption                                                         | Cancel; never start a backup                                     |
| Shared attempt budget exhausted                                           | Stop; the backup cannot bypass the cap                           |
| Safety feedback, blocked output, or token-limit truncation                | Fail closed; do not use another provider to bypass the rejection |
| Answer fails citation verification                                        | Fail closed; do not retry prose with another provider            |
| Deliberate timeout/rate-limit/tool-failure simulation                     | Show the labeled simulated handoff; no model request is made     |
| Backup fails or is absent/disabled                                        | Produce the normal safe handoff; no third attempt or loop        |

Failed primary fragments never reach the backup answer. Each actual provider attempt reserves its own slot in the same D1 lifetime counter. A primary failure plus backup request therefore consumes two slots. Missing credentials do not reserve a network-attempt slot. Reservations are conservative if cancellation occurs immediately after reservation. The output ceiling remains 400 tokens per attempt.

Unfamiliar descriptive questions can use an optional topic-classification stage capped at 64 output tokens before grounded answer generation. Both stages use the same counter and provider rules. If classification already succeeds through OpenAI, the answer reuses OpenAI for the remainder of that turn rather than calling the broken Gemini primary again. A descriptive turn is bounded to at most three network attempts across interpretation and answering; ordinary known support questions usually need one. A classification outage asks a focused clarification question rather than creating an unsolicited ticket. See `CAPABILITIES.md`.

## Configuration

```dotenv
AI_PROVIDER=gemini
GEMINI_API_KEY=your-primary-key
GEMINI_MODEL=gemini-3.5-flash-lite
OPENAI_API_KEY=your-backup-key
OPENAI_FALLBACK_ENABLED=true
OPENAI_MODEL=gpt-4.1-mini
MODEL_MAX_OUTPUT_TOKENS=400
MAX_MODEL_CALLS=100
INPUT_COST_PER_MILLION=0.40
OUTPUT_COST_PER_MILLION=1.60
```

Keys are server secrets. Hosted settings are separate from local `.env`. Deploy a saved backend version after changing the hosted environment. Disable paid backup requests with `OPENAI_FALLBACK_ENABLED=false`. The existing overall cap is preserved; enabling failover does not increase it. Prices are configurable estimates, not account billing enforcement.

## Observability and costs

The tool timeline emits `Switch to OpenAI` while backup generation runs. The prompt trace records completed, failed, or skipped provider attempts without credentials or raw provider responses. The model, tokens, and cost identify the provider that actually returned the answer, using that provider's prices.

Failed generation may have incurred charges without returning usage. `usageIncomplete` explicitly warns that the displayed completed-response usage can understate total provider charges. A missing-key skip has no such failed-network usage. Health metadata describes the configured primary and backup; it is not the identity of every answering request.

## Verify without changing production keys

```bash
npm test
npm run build
npm run verify:failover
```

The last command makes one real OpenAI request, capped at 80 output tokens, after an intentionally invalid Gemini key confined to process memory. It verifies a completed policy citation, reports model usage, and does not modify local or hosted configuration. The December 2 check passed with 194 input and 27 output OpenAI tokens, approximately $0.0001208 at the configured rates.

Regression tests cover status errors, network/timeout, error frames, incomplete streams, missing/disabled backup, cancellation before and between attempts, shared budget limits, valid/invalid citations, usage attribution, deliberate free failure simulations, and SSE/session persistence.

Error classification follows the [Gemini troubleshooting guide](https://aistudio.google.com/docs/troubleshooting) and [OpenAI error guidance](https://developers.openai.com/api/docs/guides/error-codes). The configured backup prices match the [GPT-4.1 mini model page](https://developers.openai.com/api/docs/models/gpt-4.1-mini) checked on December 2, 2026. Failover across providers is deliberately distinct from repeatedly retrying an invalid key against the same provider.
