import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../tests/support/pgliteDb";

const h = vi.hoisted(() => ({ db: null as null | { sql: (s: TemplateStringsArray, ...v: unknown[]) => Promise<Record<string, unknown>[]> } }));
vi.mock("./db", () => ({
  sql: (s: TemplateStringsArray, ...v: unknown[]) => h.db!.sql(s, ...v),
  transaction: async (qs: Promise<unknown>[]) => {
    for (const q of qs) await q;
  },
}));
vi.mock("@/core/items/items", async (orig) => {
  const m = await orig<typeof import("@/core/items/items")>();
  return { ...m, itemKind: (k: "fabric") => (k === "fabric" ? { ...m.ITEM_KINDS.fabric, max: 3 } : m.itemKind(k)) };
});

const items = await import("./items");
let db: Awaited<ReturnType<typeof createTestDb>>, u1: string, u2: string;
const fabric = (id: string, o: Record<string, unknown> = {}) => ({ id: `fabric:own-${id}`, maker: "Mine", line: "Aida", type: "aida", count: 14, code: "1", colourName: "", look: { dmc: ["3865"] }, ...o });

/** What the account holds of a kind now (not deleted), as stored; `parent`: only what belongs to that one. */
const listed = async (u: string, kind: string, parent?: string) =>
  (parent
    ? await db.sql`select data from user_items where user_id = ${u} and kind = ${kind} and parent = ${parent} and deleted_at is null order by id`
    : await db.sql`select data from user_items where user_id = ${u} and kind = ${kind} and deleted_at is null order by updated_at, id`
  ).map((r) => (typeof r.data === "string" ? JSON.parse(r.data) : r.data) as { id: string } & Record<string, unknown>);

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

describe("one's own things, a list per kind (SPEC §15.69)", () => {
  it("are kept cleaned, changed in place, and each account's own", async () => {
    await items.changeItems(u1, "fabric", items.cleanChanges("fabric", { put: [fabric("aaaa", { maker: "  Mine  " })] })!);
    await items.changeItems(u1, "fabric", items.cleanChanges("fabric", { put: [fabric("aaaa", { code: "2" })] })!);
    await items.changeItems(u2, "fabric", items.cleanChanges("fabric", { put: [fabric("bbbb")] })!);
    const mine = await listed(u1, "fabric");
    expect(mine).toEqual([expect.objectContaining({ id: "fabric:own-aaaa", maker: "Mine", code: "2", own: true })]);
    expect((await listed(u2, "fabric")).map((f) => f.id)).toEqual(["fabric:own-bbbb"]);
  });

  it("many at once; refused as a whole when the account would hold too many", async () => {
    const put = ["aaaa", "bbbb", "cccc"].map((id) => fabric(id));
    expect(await items.changeItems(u1, "fabric", items.cleanChanges("fabric", { put })!)).toBe(true);
    expect(await items.changeItems(u1, "fabric", items.cleanChanges("fabric", { put: [fabric("dddd")] })!)).toBe(false);
    // one out, one in: fits
    expect(await items.changeItems(u1, "fabric", items.cleanChanges("fabric", { put: [fabric("dddd")], remove: ["fabric:own-aaaa"] })!)).toBe(true);
    expect((await listed(u1, "fabric")).map((f) => f.id).sort()).toEqual(["fabric:own-bbbb", "fabric:own-cccc", "fabric:own-dddd"]);
  });

  it("refuses what isn't one", async () => {
    expect(items.cleanChanges("fabric", { put: [fabric("aaaa", { type: "silk" })] })).toBeNull();
    expect(items.cleanChanges("fabric", { put: [fabric("aaaa", { look: { dmc: ["nope"] } })] })).toBeNull();
    expect(items.cleanChanges("fabric", { put: "x" })).toBeNull();
    expect(items.cleanChanges("fabric", { remove: [5] })).toBeNull();
  });

  it("a project's progress belongs to it: read by its parent, and removed with the project", async () => {
    const project = { id: "project:abcd1234", name: "Bird", status: "planned", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, needs: null, created: 1 };
    const day = (d: string) => ({ id: `progress:abcd1234:${d}`, project: project.id, day: d, stitches: 10 });
    await items.changeItems(u1, "project", items.cleanChanges("project", { put: [project] })!);
    await items.changeItems(u1, "progress", items.cleanChanges("progress", { put: [day("2026-11-01"), day("2026-11-02")] })!);
    expect((await listed(u1, "progress", project.id)).map((x) => x.id)).toEqual(["progress:abcd1234:2026-11-01", "progress:abcd1234:2026-11-02"]);
    expect(await listed(u1, "progress", "project:other")).toEqual([]);
    await items.changeItems(u1, "project", { put: [], remove: [project.id] });
    expect(await listed(u1, "progress")).toEqual([]);
  });
});
