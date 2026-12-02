import type { Citation, Tier } from "../shared";
// Each unit is a single policy decision. No rule is split across chunks.
export const policies: Omit<Citation, "score">[] = [
  {
    id: "refund-pro",
    title: "Refund policy",
    section: "Pro · eligibility",
    tier: "pro",
    content:
      "Pro subscriptions qualify for a full refund within 14 days of the most recent payment if usage is below 100 API calls. An active contract and verified identity are required. Refunds are simulated in this demo. Approved refunds return to the original payment method in 5–10 business days.",
  },
  {
    id: "refund-starter",
    title: "Refund policy",
    section: "Starter · eligibility",
    tier: "starter",
    content:
      "Starter subscriptions qualify for a refund within 7 days of the most recent payment if usage is below 25 API calls. Verified identity and an active contract are required. Approved refunds return to the original payment method in 5–10 business days.",
  },
  {
    id: "refund-enterprise",
    title: "Enterprise agreement",
    section: "Refunds & credits",
    tier: "enterprise",
    content:
      "Enterprise refunds and service credits require manual review by the account manager under the signed agreement. Automated refunds are not permitted. Create a handoff ticket with contract status and payment context.",
  },
  {
    id: "cancel",
    title: "Subscription guide",
    section: "Cancellation",
    tier: "all",
    content:
      "Verified customers with an active contract can cancel subscription renewal. Access remains available until the end of the current billing period. Cancellation does not automatically issue a refund. A request to cancel must be explicit. Cancellation is simulated in this demo.",
  },
  {
    id: "upgrade",
    title: "Plan management",
    section: "Upgrades & billing",
    tier: "all",
    content:
      "Starter includes 1 seat and 1,000 API calls per month. Pro includes 10 seats, 50,000 API calls, priority support, and integrations. Enterprise includes custom limits, SSO, a dedicated account manager, and contractual SLAs. Upgrades are prorated. Plan changes require confirmation by a human billing specialist in this demo.",
  },
  {
    id: "api-pro",
    title: "Pro integration guide",
    section: "API keys & rate limits",
    tier: "pro",
    content:
      "Pro API integrations use an API key created in Settings > Developer > API keys. Send it in the Authorization: Bearer header. Pro permits 120 requests per minute. For HTTP 429, respect Retry-After and use exponential backoff with jitter. Never share an API key in chat. Revoke exposed keys immediately.",
  },
  {
    id: "api-starter",
    title: "Starter integration guide",
    section: "API keys & rate limits",
    tier: "starter",
    content:
      "Starter API integrations use an API key created in Settings > Developer > API keys. Send it in the Authorization: Bearer header. Starter permits 30 requests per minute. For HTTP 429, respect Retry-After and retry with exponential backoff. Do not share keys in chat.",
  },
  {
    id: "api-enterprise",
    title: "Enterprise integration guide",
    section: "API & SSO",
    tier: "enterprise",
    content:
      "Enterprise API rate limits are defined in the signed contract. Administrators configure SAML SSO under Settings > Security > SSO. An account manager can arrange custom integration onboarding. Do not invent a numeric enterprise rate limit.",
  },
  {
    id: "billing",
    title: "Billing & invoices",
    section: "Payment history",
    tier: "all",
    content:
      "Download invoices from Settings > Billing > Invoices. Billing administrators can update the payment method and billing address. Changes apply to future invoices. For duplicate charges or disputed payments, escalate to a billing specialist with the charge reference. Never request a full card number.",
  },
  {
    id: "security",
    title: "Account security",
    section: "Password & recovery",
    tier: "all",
    content:
      "Use Forgot password on the sign-in page to request a password reset email. Reset links expire after 30 minutes. Administrators can enable two-factor authentication under Settings > Security. If account access is compromised, escalate to the security team; never bypass identity verification.",
  },
  {
    id: "support",
    title: "Support plans",
    section: "Response times",
    tier: "all",
    content:
      "Starter support is available by email on business days. Pro receives priority chat support with a target first response within 4 business hours. Enterprise receives a dedicated account manager and the response commitments in its contract. Support targets are not uptime guarantees.",
  },
  {
    id: "data",
    title: "Data & privacy",
    section: "Export and deletion",
    tier: "all",
    content:
      "Workspace administrators can export data from Settings > Data > Export. Account deletion requests must be reviewed by the privacy team after identity verification. Never automatically delete customer data. Escalate legal, compliance, and retention questions to a specialist.",
  },
];
const synonyms: Record<string, string> = {
  refunds: "refund",
  reimburs: "refund",
  money: "refund",
  cancellation: "cancel",
  stop: "cancel",
  subscription: "plan",
  subscriptions: "plan",
  tier: "plan",
  pricing: "plan",
  payment: "billing",
  invoice: "billing",
  invoices: "billing",
  rate: "limit",
  limits: "limit",
  password: "security",
  reset: "security",
  account: "account",
  support: "support",
  help: "support",
};
export function words(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/\b(refunded|refunding)\b/g, "refund");
  return [...normalized.matchAll(/[a-z0-9]+/g)]
    .map((m) => synonyms[m[0]] || m[0])
    .filter(
      (w) =>
        w.length > 1 &&
        ![
          "the",
          "and",
          "for",
          "can",
          "you",
          "my",
          "how",
          "what",
          "with",
          "this",
          "that",
          "please",
          "your",
          "have",
          "want",
          "need",
          "would",
          "like",
          "does",
          "our",
          "are",
          "get",
          "about",
        ].includes(w),
    );
}
// Reproducible sparse feature hashing: works locally and in Qdrant without an embedding API.
export function embed(text: string): number[] {
  const vector = Array<number>(384).fill(0);
  for (const word of words(text)) {
    let hash = 2166136261;
    for (const char of word)
      hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    vector[(hash >>> 0) % vector.length] += 1;
  }
  const norm = Math.hypot(...vector) || 1;
  return vector.map((n) => n / norm);
}
export function cosine(a: number[], b: number[]): number {
  return a.reduce((n, v, i) => n + v * (b[i] || 0), 0);
}
export function hasLexicalEvidence(
  query: string,
  policy: Pick<Citation, "title" | "section" | "content">,
): boolean {
  const terms = new Set(
    words(`${policy.title} ${policy.section} ${policy.content}`),
  );
  return words(query).some((term) => terms.has(term));
}
export function localSearch(query: string, tier: Tier): Citation[] {
  const q = words(query),
    vector = embed(query);
  return policies
    .filter((p) => p.tier === tier || p.tier === "all")
    .map((p) => {
      const titleWords = words(p.title + " " + p.section);
      const boost = q.some((w) => titleWords.includes(w)) ? 0.32 : 0;
      return {
        ...p,
        score: !hasLexicalEvidence(query, p)
          ? 0
          : Math.min(
              0.98,
              cosine(vector, embed(`${p.title} ${p.section} ${p.content}`)) +
                boost,
            ),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
