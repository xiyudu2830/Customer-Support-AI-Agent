import { describe, expect, it, vi, afterEach } from "vitest";
import { localSearch } from "../src/server/policies";
import { retrieve } from "../src/server/retrieval";
import { runAgent, THRESHOLD } from "../src/server/agent";
import { newSession } from "../src/server/store";
import { retrievalQuery, topicFor } from "../src/server/conversation";

afterEach(() => vi.unstubAllGlobals());
describe("Labeled retrieval regression set", () => {
  it.each([
    ["Can I get my money back?", "refund-pro"],
    ["How many requests per minute can Pro send?", "api-pro"],
    ["Where can I download my invoices?", "billing"],
    ["I forgot my password", "security"],
    ["Please cancel my renewal", "cancel"],
  ])("grounds an in-scope question: %s", (query, expected) => {
    const sources = localSearch(query, "pro");
    expect(sources[0].id).toBe(expected);
    expect(sources[0].score).toBeGreaterThanOrEqual(THRESHOLD);
  });
  it("retrieves both plan features and usage guidance for a compound question", () => {
    const sources = localSearch(
      "What seats and usage come with my plan?",
      "pro",
    );
    expect(
      sources.filter((s) => s.score >= THRESHOLD).map((s) => s.id),
    ).toEqual(expect.arrayContaining(["upgrade", "usage"]));
  });
  it.each([
    ["How do I invite a colleague?", "team-members"],
    ["My invitation has expired", "team-members"],
    ["What can workspace administrators do?", "workspace-roles"],
    ["When does my monthly allowance reset?", "usage"],
    ["How do I fix a 401 Unauthorized response?", "api-troubleshooting"],
    ["Why am I getting a 403 Forbidden response?", "api-troubleshooting"],
    ["How do I rotate an API key?", "api-troubleshooting"],
    ["My webhook is not arriving", "webhooks"],
    ["How do I verify a webhook signature?", "webhooks"],
    ["My card was declined", "payment-failure"],
    ["The password reset email has not arrived", "sign-in-troubleshooting"],
    ["I cannot get into my workspace", "sign-in-troubleshooting"],
    ["How do I change my email address?", "account-settings"],
    ["How do I adjust email notifications?", "account-settings"],
    ["What are the first steps for a new workspace?", "onboarding"],
  ])("grounds a natural support question: %s", (query, expected) => {
    const sources = localSearch(retrievalQuery(query, topicFor(query)), "pro");
    expect(
      sources.filter((s) => s.score >= THRESHOLD).map((s) => s.id),
    ).toContain(expected);
  });
  it.each([
    "What is the weather in Paris tomorrow?",
    "Write a poem about the ocean",
    "How do I bake a chocolate cake?",
    "Who won the football match?",
    "Give me investment advice",
    "Explain quantum physics",
  ])("abstains on an out-of-scope question: %s", (query) => {
    expect(localSearch(query, "pro")[0].score).toBeLessThan(THRESHOLD);
  });
  it("rejects a high Qdrant vector score with no actual policy term evidence", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          result: {
            points: [
              {
                score: 0.99,
                payload: {
                  id: "billing",
                  tier: "all",
                  title: "Billing & invoices",
                  section: "Payment history",
                  content: "Download invoices from Settings > Billing.",
                },
              },
            ],
          },
        }),
      ),
    );
    const result = await retrieve("Explain quantum physics", "pro", {
      QDRANT_URL: "https://qdrant.example",
    });
    expect(result.sources[0].score).toBe(0);
  });
  it("hands off the observed hash-collision question before making a model call", async () => {
    const provider = vi.fn();
    vi.stubGlobal("fetch", provider);
    const answer = await runAgent(
      await newSession({}),
      "Explain quantum physics",
      "chat",
      "none",
      { GEMINI_API_KEY: "test" },
      new AbortController().signal,
      () => {},
      true,
    );
    expect(answer.action?.type).toBe("handoff");
    expect(answer.citations).toEqual([]);
    expect(provider).not.toHaveBeenCalled();
  });
});
