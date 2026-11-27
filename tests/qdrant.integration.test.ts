import { describe, expect, it } from "vitest";
import { embed, policies } from "../src/server/policies";
import { retrieve } from "../src/server/retrieval";
const url = process.env.QDRANT_TEST_URL;
describe.skipIf(!url)("Real Qdrant integration", () => {
  it("indexes the actual corpus and retrieves only authorized policy tiers", async () => {
    const collection = `relay_test_${Date.now()}`;
    const headers = { "Content-Type": "application/json" };
    const create = await fetch(`${url}/collections/${collection}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ vectors: { size: 384, distance: "Cosine" } }),
    });
    expect(create.ok).toBe(true);
    try {
      const seed = await fetch(
        `${url}/collections/${collection}/points?wait=true`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            points: policies.map((p, i) => ({
              id: i + 1,
              vector: embed(`${p.title} ${p.section} ${p.content}`),
              payload: p,
            })),
          }),
        },
      );
      expect(seed.ok).toBe(true);
      const r = await retrieve("What is the refund policy?", "starter", {
        QDRANT_URL: url,
        QDRANT_COLLECTION: collection,
      });
      expect(r.provider).toContain("Qdrant");
      expect(r.sources[0].id).toBe("refund-starter");
      expect(
        r.sources.every((p) => p.tier === "starter" || p.tier === "all"),
      ).toBe(true);
    } finally {
      await fetch(`${url}/collections/${collection}`, { method: "DELETE" });
    }
  }, 20000);
});
