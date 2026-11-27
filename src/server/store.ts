import type { Env, Session, Tier } from "../shared";
export const profiles = {
  pro: {
    id: "cus_demo_pro",
    name: "Alex Morgan",
    email: "alex@acme.demo",
    company: "Acme Studio",
    tier: "pro" as Tier,
    contract: "active" as const,
    verified: true,
  },
  starter: {
    id: "cus_demo_starter",
    name: "Jamie Chen",
    email: "jamie@northstar.demo",
    company: "Northstar",
    tier: "starter" as Tier,
    contract: "active" as const,
    verified: true,
  },
  enterprise: {
    id: "cus_demo_enterprise",
    name: "Taylor Reed",
    email: "taylor@orbit.demo",
    company: "Orbit Labs",
    tier: "enterprise" as Tier,
    contract: "active" as const,
    verified: true,
  },
  expired: {
    id: "cus_demo_expired",
    name: "Sam Rivera",
    email: "sam@sample.demo",
    company: "Sample Co.",
    tier: "pro" as Tier,
    contract: "expired" as const,
    verified: true,
  },
  unverified: {
    id: "cus_demo_unverified",
    name: "Unverified visitor",
    email: "visitor@sample.demo",
    company: "Sample Co.",
    tier: "starter" as Tier,
    contract: "active" as const,
    verified: false,
  },
};
export type ProfileKey = keyof typeof profiles;
const memory = new Map<string, Session>();
export interface Store {
  get(id: string): Promise<Session | null>;
  create(session: Session): Promise<void>;
  save(session: Session, expectedRevision: number): Promise<boolean>;
}
export function createStore(env: Env): Store {
  const db = env.DB;
  if (db)
    return {
      async get(id) {
        const row = await db
          .prepare("SELECT data FROM sessions WHERE id = ?")
          .bind(id)
          .first<{ data: string }>();
        return row ? JSON.parse(row.data) : null;
      },
      async create(session) {
        await db
          .prepare(
            "INSERT INTO sessions (id, data, revision, updated_at) VALUES (?, ?, ?, ?)",
          )
          .bind(
            session.id,
            JSON.stringify(session),
            session.revision,
            Date.now(),
          )
          .run();
      },
      async save(session, expected) {
        const result = await db
          .prepare(
            "UPDATE sessions SET data = ?, revision = ?, updated_at = ? WHERE id = ? AND revision = ?",
          )
          .bind(
            JSON.stringify(session),
            session.revision,
            Date.now(),
            session.id,
            expected,
          )
          .run();
        return result.meta.changes === 1;
      },
    };
  return {
    async get(id) {
      const s = memory.get(id);
      return s ? structuredClone(s) : null;
    },
    async create(s) {
      if (memory.size > 2000) memory.delete(memory.keys().next().value!);
      memory.set(s.id, structuredClone(s));
    },
    async save(s, expected) {
      if (memory.get(s.id)?.revision !== expected) return false;
      memory.set(s.id, structuredClone(s));
      return true;
    },
  };
}
export async function newSession(
  env: Env,
  key: ProfileKey = "pro",
): Promise<Session> {
  const session: Session = {
    id: crypto.randomUUID(),
    profile: { ...profiles[key] },
    messages: [],
    actions: [],
    createdAt: new Date().toISOString(),
    revision: 0,
  };
  await createStore(env).create(session);
  return session;
}
