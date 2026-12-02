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
  {
    id: "onboarding",
    title: "Getting started",
    section: "Workspace setup",
    tier: "all",
    content:
      "Start by checking the workspace name and subscription under Settings > Workspace. Invite teammates under Settings > Team, within the plan's seat allowance. For an API integration, create a server-side key under Settings > Developer > API keys and make a small test request. Check Settings > Usage to monitor consumption, and Settings > Billing for invoices. Relay guides these steps; it does not create real workspaces or change settings from chat.",
  },
  {
    id: "team-members",
    title: "Team invitations",
    section: "Adding and removing members",
    tier: "all",
    content:
      "Workspace owners and administrators invite colleagues from Settings > Team > Invite member. Choose the recipient's work email and the least privileged suitable role. Invitations expire after 72 hours; resend an expired invitation from the pending invitations list. Ask recipients to check spam and that they are signing in with the invited email. Check the plan's seat allowance before adding a member. Removing a member revokes their workspace access but does not delete workspace data. Relay can explain the steps but cannot send invitations or remove real members.",
  },
  {
    id: "workspace-roles",
    title: "Workspace roles",
    section: "Owners, administrators, members, and billing",
    tier: "all",
    content:
      "Owners manage workspace ownership and administrator access. Administrators manage team members, integrations, and workspace data exports. Members use workspace features but cannot administer billing, roles, or deletion. Billing administrators can view invoices and update payment methods and the billing address. Check your role under Settings > Team. An existing owner or administrator must approve role changes; Relay cannot grant permissions, transfer ownership, or bypass access checks.",
  },
  {
    id: "usage",
    title: "Usage and allowances",
    section: "Monitoring and monthly resets",
    tier: "all",
    content:
      "Settings > Usage shows API calls consumed, remaining monthly allowance, and the current billing-period reset date. The monthly allowance resets at the start of the next billing period, not necessarily on the first calendar day. The reset date and live remaining balance must be read in that workspace; Relay does not have a live usage meter. A monthly allowance is separate from the per-minute API rate limit. When the monthly allowance is exhausted, pause nonessential requests and ask a billing specialist about a plan change. Do not promise automatic overages, rollover, or an allowance increase.",
  },
  {
    id: "api-troubleshooting",
    title: "API troubleshooting",
    section: "Authentication, permissions, and transient errors",
    tier: "all",
    content:
      "For HTTP 401 or Unauthorized, check that the request uses Authorization: Bearer followed by an active API key from the correct workspace, with no extra spaces. For HTTP 403 or Forbidden, check the key's permissions, workspace membership, and subscription entitlement; do not bypass access controls. For timeout or HTTP 5xx errors, check the endpoint, connection, and request ID, then retry transient failures with bounded exponential backoff and jitter. Use an idempotency key when retrying a mutation to avoid duplicate work. For HTTP 429, follow the plan-specific rate-limit guide. To rotate a key, create a replacement under Settings > Developer > API keys, update the server secret, test a small request, then revoke the old key. Never paste secrets in support chat.",
  },
  {
    id: "webhooks",
    title: "Webhook troubleshooting",
    section: "Delivery, signatures, and retries",
    tier: "all",
    content:
      "Webhook integrations are available on Pro and Enterprise. Administrators configure an HTTPS endpoint under Settings > Developer > Webhooks. Check delivery history for the event ID, HTTP status, and latest attempt. Acknowledge a valid event with a 2xx response and process long-running work asynchronously. Non-2xx responses and timeouts can trigger retries; the exact retry schedule is shown in delivery history. Verify the signature using the endpoint's signing secret and the original raw request body. Deduplicate events by event ID. Check TLS, firewall rules, endpoint logs, and secret rotation if deliveries fail. Relay cannot inspect live endpoint logs, replay events, or reveal signing secrets.",
  },
  {
    id: "payment-failure",
    title: "Failed payments",
    section: "Declined cards and renewal issues",
    tier: "all",
    content:
      "If a card is declined or renewal payment fails, a billing administrator should open Settings > Billing, review the invoice status, and update the payment method or billing address. Check expiry, available funds, and any bank authentication request with the card issuer. Do not repeatedly submit the same payment or promise that a payment succeeded. Never share a full card number, CVV, or banking credentials in chat. If the invoice is already paid but access is still blocked, provide only the invoice or charge reference to a billing specialist. Duplicate charges, disputed payments, and chargebacks require specialist review.",
  },
  {
    id: "sign-in-troubleshooting",
    title: "Sign-in troubleshooting",
    section: "Missing reset emails and two-factor access",
    tier: "all",
    content:
      "If you are locked out or cannot sign in, use Forgot password on the sign-in page with the account's registered email. Password reset links expire after 30 minutes. If the reset email does not arrive, check spam, confirm the spelling and the original sign-in method, and request a fresh link after a short wait. Enterprise SSO users should contact their workspace administrator about the configured identity provider. For two-factor authentication, use an existing recovery code if available; never send the code in chat. If no recovery method is available, the security team must verify identity before restoring access. Relay cannot reset passwords, disable two-factor authentication, or bypass verification.",
  },
  {
    id: "account-settings",
    title: "Profile and notification settings",
    section: "Email changes and notifications",
    tier: "all",
    content:
      "Signed-in users can update their display name and request an email change from Settings > Profile. A new email must be verified before it becomes the sign-in address; workspace SSO may require an administrator instead. Adjust nonessential email notifications under Settings > Notifications. Security and billing notices cannot be disabled through chat. If email delivery is missing, check spam, the registered address, notification preferences, and workplace mail filtering. Relay can guide the steps but cannot change a real profile, verify an email address, or send a message.",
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
          "is",
          "in",
          "to",
          "on",
          "of",
          "it",
          "me",
          "do",
          "at",
          "an",
          "we",
          "be",
          "or",
          "as",
          "from",
          "am",
          "not",
          "but",
          "will",
          "was",
          "then",
          "when",
          "there",
          "they",
          "them",
          "which",
          "who",
          "why",
          "much",
          "has",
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
