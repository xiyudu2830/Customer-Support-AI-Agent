# Connect the live services

The local application and the deployed Site have separate environment settings. Configure and verify locally first, then copy only the required settings into the Site's server runtime. Never place secrets in source files, frontend variables, screenshots, or chat messages.

## Local environment

Copy `.env.example` to `.env` if `.env` does not exist. Keep existing values when updating it.

```dotenv
AI_PROVIDER=gemini
GEMINI_API_KEY=your-google-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
MODEL_MAX_OUTPUT_TOKENS=400
OPENAI_API_KEY=your-project-api-key
OPENAI_MODEL=gpt-4.1-mini
OPENAI_MAX_OUTPUT_TOKENS=400
MAX_MODEL_CALLS=100
QDRANT_URL=https://your-cluster-endpoint
QDRANT_API_KEY=your-cluster-api-key
QDRANT_COLLECTION=relay_policies
```

`.env` is ignored by Git. Use a model the API project can access. The provider adapter requires Chat Completions streaming, temperature, and a completion-token limit. Changing models can also require updating the configured per-token prices.

For Qdrant, use a collection-scoped credential with the access required for initial collection creation, indexing, and upserting the fictional policy corpus. After seeding, the deployed app only needs query access. Preserve the HTTPS endpoint provided for the cluster; a localhost endpoint is usable only for local development.

```bash
npm run db:seed
npm run verify:services
npm run dev
```

The seed command upserts the 12 demo chunks. It does not delete an existing collection. Use the dedicated `relay_policies` collection rather than a collection holding other data. `verify:services` performs one real model request when a model key is configured, verifies a tier-filtered Qdrant query when its URL is configured, and prints no credential values. An unconfigured service is explicitly skipped.

## Hosted configuration

Set the chosen provider key (`GEMINI_API_KEY` or `OPENAI_API_KEY`) and `QDRANT_API_KEY` as server secrets. Gemini is preferred when both keys are present; set `AI_PROVIDER` explicitly for hosted deployments. The Gemini deployment does not retain an OpenAI key, so quota failures cannot consume OpenAI credits. Set the matching model, Qdrant URL, collection, timeout, and price values as runtime settings. Redeploy the existing saved Site version or publish the updated source to activate a new environment revision. Do not change `.openai/hosting.json` to store credentials.

Check `/api/health` after deployment. `mode: live` and `retrieval: qdrant` indicate that those providers are configured; successful calls must still be verified with:

```bash
npm run smoke -- https://relay-support-agent-xiyudu.coytang3.chatgpt.site
```

This creates a fictional session and checks grounding, simulated refund execution, receipt recall through the voice-mode API, retry idempotency, out-of-scope handoff, and session restoration. It does not test physical audio capture or playback.

The hosted model budget is shared across sessions and deployments. It allows 100 attempts by default; failed attempts also count. Model output is capped at 400 tokens, while tool receipts and handoffs do not call the model. Increase the attempt limit only deliberately, or set it to zero to disable generation. This application limit does not change the provider account's billing settings.

## GitHub publication

Authenticate local Git for write access to `xiyudu2830/Customer-Support-AI-Agent`, or connect the GitHub integration with access to that repository. Authentication is complete only after a push succeeds. The existing GitHub remote is preserved; the Site's source mirror is a separate destination. After publication, inspect the repository's CI run, including the real Qdrant container test.

## Voice rehearsal and Loom

Use Chrome or Edge on the deployed HTTPS URL. Allow microphone access and wear headphones. Ask about refund eligibility, request a simulated refund, then ask its status in voice mode. Ask about API setup and interrupt the spoken response with a question about invoices. Test the Stop control and continue the same session in chat.

Confirm that the waveform follows microphone input, interim words appear, the interrupted answer stops, the final utterance is sent once, and the next response uses the existing session. Browser recognition and room acoustics must be tested on the actual recording device. Then record the screen and webcam using `docs/WALKTHROUGH.md`; add the resulting Loom URL to the submission.
