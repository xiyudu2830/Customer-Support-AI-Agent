# Screen and webcam recording runbook

Use this alongside [TRANSCRIPT.md](TRANSCRIPT.md). Target 6–8 minutes. [PROJECT_GUIDE.md](PROJECT_GUIDE.md) explains the product and code before rehearsal. A reference screen video is a rehearsal aid; the final Loom must include the owner's webcam and working microphone.

## Prepare once

1. Open https://relay-support-workspace.vercel.app in Chrome or Edge. Use a dedicated window, approximately 1440 × 900, at a readable zoom level. Close unrelated tabs in that window.
2. Keep the repository, README architecture, and `docs/REVIEW.md` ready in another tab. Never display `.env`, API dashboards, credentials, or token-bearing command output.
3. In Settings select **Alex Morgan · Pro · Active**. Confirm **Service resilience test → Normal operation**. Changing customer starts a fresh conversation and turns tests off.
4. Start Voice once, grant microphone access, and test transcript and playback. Use headphones. Check that the waveform follows your voice and that a spoken interruption stops playback. End Voice and start a new conversation.
5. In Loom select screen + camera + microphone. Position the webcam away from the message, receipt, citations, waveform, and workflow. Make a ten-second test and listen to playback.
6. Confirm the header says Live AI and Settings reports Qdrant. If the model is unavailable, resolve the configuration or state the actual mode honestly. Do not present deterministic policy rendering as live generation.

## Follow the shot list

| Target time | On-screen action                                                                       | Evidence to make visible                                                             |
| ----------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 0:00–0:35   | Introduce Support desk and the Pro customer; ask `What can you do for me?`             | Public URL, capability categories, no ticket, Chat/Voice toggle                      |
| 0:35–1:30   | Click Check refund eligibility; open Tool events and a citation                        | Identity, subscription, contract, retrieval; complete Pro policy                     |
| 1:30–2:10   | Send `Please issue my refund`, then repeat                                             | Completed simulated receipt; same reference                                          |
| 2:10–2:40   | Turn on Voice; say `What is the status of that refund?`                                | Microphone waveform, interim transcript, Voice label, recalled reference             |
| 2:40–3:25   | Ask about API setup; during playback say `Actually, where can I download my invoices?` | Playback stops; final utterance appears once; invoice answer uses the same session   |
| 3:25–3:50   | End Voice; send `Explain quantum physics`                                              | Clear outside-scope handoff and reason, no unsupported answer                        |
| 3:50–4:15   | Select Enterprise; send `Please issue my refund`                                       | Account-manager handoff; no execute-action tool                                      |
| 4:15–4:40   | Select Pro; enable Simulate model timeout; ask `How do I integrate the API?`           | Persistent test banner, labeled timeout, failed generation step                      |
| 4:40–5:10   | Click Return to normal; inspect the drawer                                             | Final fallback verdict, context, tokens, latency, cost estimate                      |
| 5:10–6:20   | Show README, policies, retrieval adapter, and state machine                            | Decision chunks, tier filter, lexical evidence guard, application-side authorization |
| 6:20–7:00   | Show review evidence and deliverable links                                             | Full source, `.env.example` filename only, tests, public URL                         |

## What the demonstration proves

Chat shows actual backend tool events and a live model answer when configured. The refund demonstrates mocked orchestration and per-session idempotency, not a payment. The voice scene must show microphone input, transcript, playback, and spoken interruption. Button-only Stop proves explicit cancellation, not acoustic barge-in.

Keep the timeout banner visible and describe it as a deliberate simulation. An ordinary Enterprise refund is a contract-rule handoff, not a provider failure. Qdrant's name in health metadata shows configuration; the real integration test and grounded public smoke check supply execution evidence.

## Recover cleanly during rehearsal

- If speech recognition is unavailable, restart Voice, check microphone permission, and use a supported browser. Record the scene again after recognition works.
- If speaker echo is recognized as user speech, use headphones and reduce output volume. Do not edit a failed interruption into a claimed success.
- If generation finishes before you interrupt, interrupt spoken playback. That is a valid part of the implemented voice pipeline.
- If the Service test active banner appears unexpectedly, click Return to normal.
- Start a new conversation for a fresh simulated receipt. Reset does not delete older D1 records.
- If Gemini is rate-limited, the configured OpenAI backup may answer once. Show the actual answering model and provider attempts. If both fail, wait before retrying. Deliberate failure simulations still create a free handoff instead of spending backup credits.

## Final submission check

Play the complete recording once. Confirm 5–8 minutes, a visible webcam, readable text, the intended microphone and assistant audio, and no exposed secrets. Open the Loom link in a signed-out window to verify reviewer access. Submit the repository, public app, and final Loom links together. The video link must point to an actual recording, not this runbook or a screenplay.
