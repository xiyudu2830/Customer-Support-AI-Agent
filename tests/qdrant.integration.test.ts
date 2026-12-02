import { describe, expect, it } from "vitest";
import { embed, policies } from "../src/server/policies";
import { retrieve } from "../src/server/retrieval";
const url = process.env.QDRANT_TEST_URL;
describe.skipIf(!url)("Real Qdrant integration", () => {
  it("indexes the actual corpus and retrieves only authorized policy tiers", async () => {
    const collection = `relay_test_${Date.now()}`;
    const headers = {
      "Content-Type": "application/json",
      ...(process.env.QDRANT_TEST_API_KEY
        ? { "api-key": process.env.QDRANT_TEST_API_KEY }
        : {}),
    };
    const create = await fetch(`${url}/collections/${collection}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ vectors: { size: 384, distance: "Cosine" } }),
    });
    expect(create.ok).toBe(true);
    try {
      const index = await fetch(
        `${url}/collections/${collection}/index?wait=true`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({ field_name: "tier", field_schema: "keyword" }),
        },
      );
      expect(index.ok).toBe(true);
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
      for (const tier of ["starter", "pro", "enterprise"] as const) {
        const r = await retrieve("What is the refund policy?", tier, {
          QDRANT_URL: url,
          QDRANT_COLLECTION: collection,
          QDRANT_API_KEY: process.env.QDRANT_TEST_API_KEY,
        });
        expect(r.provider).toContain("Qdrant");
        expect(r.sources[0].id).toBe(`refund-${tier}`);
        expect(
          r.sources.every((p) => p.tier === tier || p.tier === "all"),
        ).toBe(true);
        const unrelated = await retrieve("Explain quantum physics", tier, {
          QDRANT_URL: url,
          QDRANT_COLLECTION: collection,
          QDRANT_API_KEY: process.env.QDRANT_TEST_API_KEY,
        });
        expect(unrelated.sources.every((source) => source.score === 0)).toBe(
          true,
        );
      }
    } finally {
      await fetch(`${url}/collections/${collection}`, {
        method: "DELETE",
        headers,
      });
    }
  }, 20000);
});
