import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createStore, newSession } from "../src/server/store";
import type { D1Database } from "../src/shared";
describe("D1 SQL contract", () => {
  it("applies the migration and enforces compare-and-swap updates", async () => {
    const sqlite = new DatabaseSync(":memory:");
    sqlite.exec(
      readFileSync("drizzle/0000_sessions.sql", "utf8").replaceAll(
        "--> statement-breakpoint",
        "",
      ),
    );
    const db = {
      prepare(sql: string) {
        return {
          bind(...values: unknown[]) {
            return {
              async first() {
                return (
                  sqlite.prepare(sql).get(...(values as (string | number)[])) ||
                  null
                );
              },
              async run() {
                return {
                  meta: {
                    changes: Number(
                      sqlite
                        .prepare(sql)
                        .run(...(values as (string | number)[])).changes,
                    ),
                  },
                };
              },
            };
          },
        };
      },
    } as unknown as D1Database;
    const session = await newSession({ DB: db });
    const store = createStore({ DB: db });
    expect((await store.get(session.id))?.profile.tier).toBe("pro");
    session.revision = 1;
    expect(await store.save(session, 0)).toBe(true);
    expect(await store.save(session, 0)).toBe(false);
    expect((await store.get(session.id))?.revision).toBe(1);
    sqlite.close();
  });
});
