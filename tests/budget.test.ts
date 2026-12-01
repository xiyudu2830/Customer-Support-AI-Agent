import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reserveModelCall } from "../src/server/budget";
import type { D1Database } from "../src/shared";

describe("Shared model-call budget", () => {
  it("atomically stops calls at the lifetime cap across separate requests", async () => {
    const sql = new DatabaseSync(":memory:");
    sql.exec(readFileSync("drizzle/0001_model_usage.sql", "utf8"));
    const db = {
      prepare(query: string) {
        return {
          bind(...values: number[]) {
            return {
              async first() {
                return sql.prepare(query).get(...values) || null;
              },
            };
          },
        };
      },
    } as unknown as D1Database;
    const env = { DB: db, MAX_MODEL_CALLS: "2" };
    await reserveModelCall(env);
    await reserveModelCall(env);
    await expect(reserveModelCall(env)).rejects.toThrow("budget is exhausted");
    expect(
      sql.prepare("SELECT calls FROM model_usage WHERE bucket = 'openai'").get()
        ?.calls,
    ).toBe(2);
    sql.close();
  });
  it("allows disabling model requests without contacting the provider", async () => {
    await expect(reserveModelCall({ MAX_MODEL_CALLS: "0" })).rejects.toThrow(
      "budget is exhausted",
    );
  });
});
