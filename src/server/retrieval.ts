import { embed, hasLexicalEvidence, localSearch } from "./policies";
import type { Citation, Env, Tier } from "../shared";
export async function retrieve(
  query: string,
  tier: Tier,
  env: Env,
  signal?: AbortSignal,
): Promise<{ sources: Citation[]; provider: string }> {
  if (!env.QDRANT_URL)
    return {
      sources: localSearch(query, tier),
      provider: "Embedded vector index · 384d",
    };
  const url = env.QDRANT_URL.replace(/\/$/, "");
  const response = await fetch(
    `${url}/collections/${env.QDRANT_COLLECTION || "relay_policies"}/points/query`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(env.QDRANT_API_KEY ? { "api-key": env.QDRANT_API_KEY } : {}),
      },
      body: JSON.stringify({
        query: embed(query),
        limit: 6,
        with_payload: true,
        filter: { must: [{ key: "tier", match: { any: [tier, "all"] } }] },
      }),
      signal: AbortSignal.any([
        AbortSignal.timeout(5000),
        ...(signal ? [signal] : []),
      ]),
    },
  );
  if (!response.ok)
    throw new Error(
      "The policy database is unavailable. A specialist can help.",
    );
  const data = (await response.json()) as {
    result: { points: { score: number; payload: Omit<Citation, "score"> }[] };
  };
  const local = localSearch(query, tier);
  const sources = data.result.points
    .map((p) => ({
      ...p.payload,
      score: !hasLexicalEvidence(query, p.payload)
        ? 0
        : Math.max(
            p.score,
            local.find((l) => l.id === p.payload.id)?.score || 0,
          ),
    }))
    .filter((p) => p.tier === tier || p.tier === "all")
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  return { sources, provider: "Qdrant · cosine · 384d" };
}
