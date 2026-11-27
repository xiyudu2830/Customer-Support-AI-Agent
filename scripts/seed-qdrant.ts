import { loadEnv } from "vite";
import { policies, embed } from "../src/server/policies";
const env = { ...loadEnv("development", process.cwd(), ""), ...process.env };
const url = (env.QDRANT_URL || "http://127.0.0.1:6333").replace(/\/$/, "");
const collection = env.QDRANT_COLLECTION || "relay_policies";
const headers = {
  "Content-Type": "application/json",
  ...(env.QDRANT_API_KEY ? { "api-key": env.QDRANT_API_KEY } : {}),
};
async function call(path: string, method: string, body?: unknown) {
  const r = await fetch(url + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw new Error(`Qdrant returned ${r.status}: ${await r.text()}`);
  return r;
}
const existing = await fetch(`${url}/collections/${collection}`, { headers });
if (existing.status === 404)
  await call(`/collections/${collection}`, "PUT", {
    vectors: { size: 384, distance: "Cosine" },
  });
else if (!existing.ok)
  throw new Error(`Cannot inspect collection (${existing.status})`);
await call(`/collections/${collection}/index`, "PUT", {
  field_name: "tier",
  field_schema: "keyword",
});
await call(`/collections/${collection}/points?wait=true`, "PUT", {
  points: policies.map((p, i) => ({
    id: i + 1,
    vector: embed(`${p.title} ${p.section} ${p.content}`),
    payload: p,
  })),
});
console.log(`Indexed ${policies.length} policy chunks into ${collection}.`);
