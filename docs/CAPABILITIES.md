# Relay capabilities and conversation behavior

Relay is a support agent for the fictional SaaS product described by its policy corpus. The visible sample account supplies a subscription tier, contract status, and mock payment context. Product setting paths in answers refer to that sample SaaS product; this support workspace is not a complete billing or team-management console.

## Ask in your own words

| Need                        | Example                                         | Outcome                                                                                     |
| --------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Discover capabilities       | What can you do for me?                         | Direct explanation, no ticket or model call                                                 |
| Understand the agent        | Are you an AI? Where do your answers come from? | Explain model, sources, observability, and simulated account tools                          |
| Describe an unclear issue   | My API request is failing                       | Ask for the error/status and failing step                                                   |
| Troubleshoot authentication | It says 401 Unauthorized                        | Retrieve authentication guidance and explain checks                                         |
| Invite a colleague          | How do I invite a teammate?                     | Explain permissions, seat checks, and invitation settings                                   |
| Follow up naturally         | How long is the invitation valid?               | Keep the team topic and cite the 72-hour invitation rule                                    |
| Recover sign-in             | I cannot get into my workspace                  | Explain password recovery, missing email, SSO, and identity-verification boundaries         |
| Manage usage                | When does my monthly allowance reset?           | Explain billing-period resets and where to read the actual date                             |
| Resolve payment issues      | My card was declined                            | Explain safe billing checks without requesting card secrets                                 |
| Debug webhooks              | My webhook is not arriving                      | Explain delivery history, endpoint responses, retries, signatures, and deduplication        |
| Compare plans               | Compare Starter, Pro, and Enterprise            | Cite published features; do not invent prices or Enterprise limits                          |
| Review account context      | Which plan am I on?                             | Read the verified server-owned sample profile                                               |
| Check refund eligibility    | Am I eligible for a refund?                     | Check identity, tier, contract, payment age, and usage                                      |
| Simulate a refund           | Please issue my refund                          | Authorize in application code and persist an idempotent simulated receipt                   |
| Simulate cancellation       | Please cancel my renewal                        | Cancel the sample renewal and explain access through the billing period                     |
| Recall an action            | What is the status of that refund?              | Return the saved receipt across chat and voice without another model request                |
| Learn a sensitive policy    | How does account deletion work?                 | Explain the reviewed procedure without executing deletion or creating an unsolicited ticket |
| Request a specialist        | I want to speak to a person                     | Create a clearly labeled simulated handoff                                                  |

## How wording is understood

Clear conversation and support phrases use inexpensive routes. A descriptive request with unfamiliar wording can use one model classification capped at 64 output tokens. Only a topic from the supported catalog, `clarify`, or `out_of_scope` is accepted. The raw response is never executed. The classifier uses the same Gemini-first/OpenAI-backup policy and the same lifetime attempt counter as answer generation. A normal unfamiliar request can therefore require one classification plus one grounded-answer request; eligible provider failures can add their bounded backup attempts.

The topic expands the retrieval query; Qdrant still filters by subscription tier. Sources below the 0.390 threshold never enter the answer context. The model explains the retrieved procedures in natural English, and citation IDs must match those sources before text is released. Classification and answer usage are accumulated, with actual provider prices and incomplete-failed-usage warnings where appropriate. Routing prompts and decisions are included in trace context.

Short follow-ups keep the immediately preceding topic. Long new issue descriptions are not forced into an old subject just because they contain “it.” A bare “yes” applies only to a current, non-interrupted proposal; after changing topics, name the requested action again. Next-step buttons reflect the response topic and are examples, not the only accepted questions.

## When a handoff is appropriate

- The user explicitly asks for a person.
- An actual refund or cancellation fails identity/contract checks, or an Enterprise refund needs agreement review.
- A duplicate/disputed charge, compromised account, or actual deletion request requires specialist authority.
- A clearly unrelated request is outside this support service.
- The configured database, both model providers, citation verification, or an action tool cannot safely complete the request.

An unclear request or a weak policy match asks for clarification. A service outage during optional interpretation also asks for clarification. No simulated ticket is represented as a live chat connection or an external helpdesk submission.

## What remains simulated or unavailable

Only refund and renewal cancellation are executable mock account actions. Invitations, key rotation, payment updates, exports, and recovery are guided procedures. The agent cannot inspect live endpoint logs, read a real usage meter, reset passwords, send email, issue real money, or contact an external specialist. Unknown prices, reset dates, payment outcomes, and contract terms must be read in the actual product or reviewed by a person. Browser voice still requires device-level microphone and acoustic interruption rehearsal.

## Verification

```bash
npm test
npm run build
npm run smoke:conversation -- http://127.0.0.1:8791
# Or target the deployed public frontend; this makes live model requests:
npm run smoke:conversation -- https://relay-support-workspace.vercel.app
```

The conversation smoke exercises discovery, agent explanation, clarification, 401 troubleshooting, invitation follow-up, unfamiliar wording, and persisted topic context. Ordinary unit tests mock providers; the real Qdrant suite uses an isolated temporary collection. These checks are not a guarantee that every paraphrase or model claim is correct.
