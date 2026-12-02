export type Tier = "starter" | "pro" | "enterprise";
export type Scenario = "none" | "timeout" | "rate_limit" | "tool_failure";
export const SCENARIO_LABELS: Record<Scenario, string> = {
  none: "Normal operation",
  timeout: "Model timeout",
  rate_limit: "Model rate limit",
  tool_failure: "Tool service failure",
};
export interface Profile {
  id: string;
  name: string;
  email: string;
  company: string;
  tier: Tier;
  contract: "active" | "expired";
  verified: boolean;
}
export interface Citation {
  id: string;
  title: string;
  section: string;
  content: string;
  score: number;
  tier: string;
}
export interface Step {
  id: string;
  name: string;
  status: "running" | "done" | "error";
  detail: string;
  duration?: number;
  output?: unknown;
}
export interface Metrics {
  latencyMs: number;
  firstTokenMs: number;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  tokensEstimated: boolean;
  model: string;
  confidence: number;
  retrieval: string;
  traceId: string;
  provider?: "gemini" | "openai";
  providerAttempts?: ProviderAttempt[];
  usageIncomplete?: boolean;
}
export interface ProviderAttempt {
  provider: "gemini" | "openai";
  model: string;
  status: "completed" | "failed" | "skipped";
  reason?: string;
}
export interface Trace {
  system: string;
  context: string;
  historyTurns: number;
  verification: string;
  tools: string[];
  providerAttempts?: ProviderAttempt[];
}
export interface Action {
  id: string;
  type: string;
  status: string;
  detail: string;
}
export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: "chat" | "voice";
  steps?: Step[];
  citations?: Citation[];
  metrics?: Metrics;
  trace?: Trace;
  action?: Action;
  escalated?: boolean;
  interrupted?: boolean;
  simulation?: Exclude<Scenario, "none">;
  resolution?:
    "conversation" | "clarification" | "answer" | "action" | "handoff";
  suggestions?: string[];
  supportContext?: {
    topic: string;
    query: string;
    pendingAction?: "refund" | "cancel";
  };
  createdAt: string;
}
export interface Session {
  id: string;
  profile: Profile;
  messages: Message[];
  actions: Action[];
  createdAt: string;
  revision: number;
  busyUntil?: number;
  activeTurn?: string;
}
export interface Env {
  AI_PROVIDER?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  GEMINI_INPUT_COST_PER_MILLION?: string;
  GEMINI_OUTPUT_COST_PER_MILLION?: string;
  MODEL_MAX_OUTPUT_TOKENS?: string;
  OPENAI_API_KEY?: string;
  OPENAI_FALLBACK_ENABLED?: string;
  OPENAI_MODEL?: string;
  OPENAI_TIMEOUT_MS?: string;
  OPENAI_MAX_OUTPUT_TOKENS?: string;
  MAX_MODEL_CALLS?: string;
  QDRANT_URL?: string;
  QDRANT_API_KEY?: string;
  QDRANT_COLLECTION?: string;
  INPUT_COST_PER_MILLION?: string;
  OUTPUT_COST_PER_MILLION?: string;
  DB?: D1Database;
  DEV_ORIGIN?: string;
  PUBLIC_APP_ORIGINS?: string;
}
export interface D1Database {
  prepare(sql: string): {
    bind(...values: unknown[]): {
      first<T>(): Promise<T | null>;
      run(): Promise<{ meta: { changes: number } }>;
    };
    first<T>(): Promise<T | null>;
  };
}
export type AgentEvent =
  | { type: "step"; data: Step }
  | { type: "delta"; data: { text: string } }
  | { type: "sources"; data: Citation[] }
  | { type: "metrics"; data: Metrics }
  | { type: "trace"; data: Trace }
  | { type: "action"; data: Action }
  | { type: "done"; data: { message: Message; session: Session } }
  | { type: "error"; data: { message: string } };
