# Architecture decisions

## React + Fetch API backend

The task allows React and Node. Vite keeps the UI build simple, while a Fetch API backend runs unchanged through a Node adapter or on a Worker. A custom build embeds the small set of text assets into the Worker. This avoids a second asset deployment and keeps API and frontend on the same origin. Larger applications should use a CDN asset binding rather than embedding a growing bundle.

## A constrained custom state machine

The five principal tools verify identity, resolve subscription, check contract, retrieve policies, and execute a simulated action. Grounding verification and handoff are additional states. The order is intentional: tier and contract checks precede retrieval and action authorization. No LLM-generated function name or JSON payload is trusted to authorize an action.

This gives predictable failure behavior and a compact trace. Fast English rules handle clear requests, ordinary conversation, and focused clarification. Unfamiliar descriptive wording can invoke one bounded model classification returning a single allowlisted topic. That topic selects retrieval context; it cannot authorize tools, choose a customer, grant access, or execute an action. A malformed result or interpretation outage asks for clarification. Both classification and answer generation use the same provider failover, token ceiling, lifetime attempt cap, and usage accounting. This remains less flexible than an open-ended planner.

## Qdrant optional, deterministic local retrieval by default

A reviewer can run the app without a model account or hosted database. The exact same feature-hashed vectors can be stored in Qdrant, and the adapter uses server-side tier metadata filtering. The embedded index is clearly labeled in metrics. It is not described as a live Qdrant deployment.

The trade-off is weak paraphrase recall and possible feature-hash collisions. For a large corpus, use a learned embedding model, an evaluated hybrid retriever, metadata access rules, and a calibrated abstention threshold. Atomic chunks currently keep all decision conditions together; overlap is unnecessary for this authored corpus.

The review reproduced a high-score collision for an unrelated quantum-physics question. Both adapters require normalized query terms to occur in the actual candidate text before retaining its vector score. The expanded corpus also excludes common function words from embeddings and uses topic expansion for paraphrases. Policy or normalization edits require re-seeding Qdrant; the published 21-chunk collection was synchronized for this release. The labeled regression set is a focused guard against regressions, not a broad accuracy benchmark.

## Clarify before escalating

Capability questions and social acknowledgements do not need policy search. A vague issue should request the missing error or task instead of manufacturing a specialist ticket. Public sign-in guidance is useful even before identity verification; private account details and account changes still require verified state. Enterprise refund rules and deletion procedures can be explained without opening a ticket, while actual requests requiring human authority retain that path. Bare confirmation applies only to the immediately preceding actionable proposal; stale or interrupted context cannot authorize a mutation.

## SSE over WebSockets

The client sends one question and consumes a sequence of progress and answer events. SSE framing over a streamed POST supports cookies, AbortController, and structured events without a WebSocket connection lifecycle. It is appropriate for this request/response voice pipeline. A low-latency, full-duplex audio product would benefit from WebRTC with a dedicated realtime provider.

## Validate before displaying model output

The provider streams to the backend, but the backend buffers the answer until citation identifiers pass validation. UI tool progress remains live throughout. This raises time to first answer token and avoids showing an invalid answer before rejecting it. Citation membership checks are limited: a cited claim can still be wrong. Production needs evaluated entailment verification and policy-specific invariant checks.

## Browser voice

Using browser speech capabilities keeps voice accessible without another secret or audio backend. The microphone analyser shows real sound; final recognition uses the same server session as typed chat. Transcription and TTS are separate from model inference. Echo suppression is heuristic; headphones and the explicit Stop control provide reliable demonstration conditions.

## Durable sessions and action receipts

The hosted D1 store supports optimistic concurrency. An expiring lease rejects overlapping turns. Actions are committed before prose generation, so failure after a simulated refund does not roll it back or erase the reference. The stable receipt is returned on retry in the same session. The local memory adapter deliberately does not claim durability across server restarts, and new demo sessions deliberately have independent fixture state.

No real account is authenticated. No real refund, email, helpdesk ticket, or destructive account change occurs. Authentication, per-tenant authorization, data retention, provider quotas, and cross-session action idempotency are explicit production follow-ups.
