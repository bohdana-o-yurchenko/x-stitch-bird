import { describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../tests/support/pgliteDb";
import { cleanPriceRecord, foldPrices, splitPrices, type Prices } from "@/core/stash/prices";

/* B68 017 (§16.2): prices split into a record per key — both shapes read, the split idempotent, an old tab's write folded in. */

const h = vi.hoisted(() => ({ db: null as null | { sql: (s: TemplateStringsArray, ...v: unknown[]) => Promise<Record<string, unknown>[]> } }));
vi.mock("./db", () => ({
  sql: (s: TemplateStringsArray, ...v: unknown[]) => h.db!.sql(s, ...v),
  transaction: async (qs: Promise<unknown>[]) => {
    for (const q of qs) await q;
  },
}));
const items = await import("./items");

const old: Prices = { id: "prices", currency: "EUR", floss: { DMC: 1.2 }, beads: { "Mill Hill/Glass Seed": 3 }, fabric: { "35x50": 12 } };

describe("prices, a record per key", () => {
  it("the cleaner reads both shapes; folded, they are the same prices", () => {
    expect(cleanPriceRecord(old)).toEqual(old);
    const split = splitPrices(old);
    expect(split.map((r) => cleanPriceRecord(r))).toEqual(split);
    expect(foldPrices(split, "UAH")).toEqual(old);
    expect(foldPrices([old, { id: "price:floss:DMC", table: "floss", key: "DMC", value: 2 }], "UAH").floss).toEqual({ DMC: 2 });
    expect(cleanPriceRecord({ id: "price:floss:DMC", table: "floss", key: "Anchor", value: 2 })).toBeNull();
  });

  it("017 splits the one record, idempotent; an old tab writing the one record after it is split by the server", async () => {
    const db = await createTestDb({ before: "017" });
    h.db = db;
    try {
      const u = (await db.pg.query<{ id: string }>(`insert into neon_auth."user" (email) values ('p@example.com') returning id`)).rows[0]!.id;
      await db.pg.query(`insert into user_items (user_id, kind, id, data) values ($1, 'price', 'prices', $2)`, [u, JSON.stringify(old)]);
      await db.migrate();
      const alive = async () => (await db.pg.query<{ id: string; data: Record<string, unknown> }>(`select id, data from user_items where kind = 'price' and deleted_at is null order by id`)).rows;
      const first = await alive();
      expect(first.map((r) => r.id)).toEqual(["price:beads:Mill Hill/Glass Seed", "price:currency", "price:fabric:35x50", "price:floss:DMC"]);
      expect(foldPrices(first.map((r) => r.data as never), "UAH")).toEqual(old);
      await db.migrate(["017_prices.sql"]);
      expect(await alive()).toEqual(first);
      // an app from before saves the one record: DMC changed, the fabric cut gone
      await items.changeItems(u, "price", items.cleanChanges("price", { put: [{ ...old, floss: { DMC: 1.5 }, fabric: {} }] })!);
      const after = await alive();
      expect(after.map((r) => r.id)).toEqual(["price:beads:Mill Hill/Glass Seed", "price:currency", "price:floss:DMC"]);
      expect(foldPrices(after.map((r) => r.data as never), "UAH")).toEqual({ ...old, floss: { DMC: 1.5 }, fabric: {} });
    } finally {
      await db.close();
    }
  });
});
