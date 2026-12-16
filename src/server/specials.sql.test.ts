import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../tests/support/pgliteDb";

const h = vi.hoisted(() => ({ db: null as null | { sql: (s: TemplateStringsArray, ...v: unknown[]) => Promise<Record<string, unknown>[]> } }));
vi.mock("./db", () => ({
  sql: (s: TemplateStringsArray, ...v: unknown[]) => h.db!.sql(s, ...v),
  transaction: async (qs: Promise<unknown>[]) => {
    for (const q of qs) await q;
  },
}));

const specials = await import("./specials");

let db: Awaited<ReturnType<typeof createTestDb>>, u1: string, u2: string;
const tick = (id: string, o: Record<string, unknown> = {}) => ({ id, name: "Tick", w: 1, h: 1, lines: [{ x1: 0, y1: 0.5, x2: 0.5, y2: 1 }, { x1: 0.5, y1: 1, x2: 1, y2: 0 }], ...o });

beforeAll(async () => {
  db = await createTestDb();
  h.db = db;
});
afterAll(() => db.close());
beforeEach(async () => {
  await db.clear();
  u1 = await db.user();
  u2 = await db.user();
});

describe("an account's own special stitches (SPEC §15.62)", () => {
  it("are stored as drawn, the sewing order kept, changed in place, each user's own", async () => {
    expect(await specials.putSpecial(u1, tick("own:a"))).toBe(true);
    expect(await specials.putSpecial(u1, tick("own:a", { name: "Tick 2", lines: [{ x1: 1, y1: 0, x2: 0, y2: 1 }] }))).toBe(true);
    await specials.putSpecial(u2, tick("own:b"));
    expect(await specials.listSpecials(u1)).toEqual([tick("own:a", { name: "Tick 2", lines: [{ x1: 1, y1: 0, x2: 0, y2: 1 }] })]);
    await specials.deleteSpecial(u1, "own:b");
    expect(await specials.listSpecials(u2)).toHaveLength(1);
    await specials.deleteSpecial(u1, "own:a");
    expect(await specials.listSpecials(u1)).toEqual([]);
  });

  it("are refused past the most one account keeps; changing one still works", async () => {
    // (records since B68 016)
    for (let i = 0; i < specials.MAX_SPECIALS; i++) await db.sql`insert into user_items (user_id, kind, id, data) values (${u1}, 'special', ${`own:${i}`}, ${JSON.stringify({ id: `own:${i}`, name: "x", w: 1, h: 1, lines: [] })}::jsonb)`;
    expect(await specials.putSpecial(u1, tick("own:new"))).toBe(false);
    expect(await specials.putSpecial(u1, tick("own:3"))).toBe(true);
  });
});
