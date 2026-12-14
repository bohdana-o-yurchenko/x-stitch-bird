import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../tests/support/pgliteDb";

/*
 * Migration 011 (B68 §6.1, §16.2): the per-user counter, tombstones, and writes through today's routes stamped by the
 * triggers. A pull reads `seq > cursor`; these tests check that every write leaves something to read there.
 */

const h = vi.hoisted(() => ({ db: null as null | { sql: (s: TemplateStringsArray, ...v: unknown[]) => Promise<Record<string, unknown>[]> } }));
vi.mock("./db", () => ({
  sql: (s: TemplateStringsArray, ...v: unknown[]) => h.db!.sql(s, ...v),
  transaction: async (qs: Promise<unknown>[]) => {
    for (const q of qs) await q;
  },
}));
vi.mock("./storage", () => ({ assets: { delete: async () => {}, upload: async () => {}, url: () => "" } }));
vi.mock("./access", async (orig) => ({ ...(await orig<typeof import("./access")>()), planOf: async () => "pro", limitsOf: async () => ({ versions: 1e9, photos: 1e12 }) }));

const items = await import("./items");
const patterns = await import("./patterns");
const sync = await import("./sync");
const live = await import("./live");
let db: Awaited<ReturnType<typeof createTestDb>>, u1: string, u2: string;

const project = (id: string) => ({ id: `project:${id}`, name: "Owl", status: "wish", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, needs: null, created: 1 });
const day = (p: string, d: string) => ({ id: `progress:${p}:${d}`, project: `project:${p}`, day: d, stitches: 10 });
const stash = (ref: string, skeins = 1) => ({ id: `stash:${ref}`, what: "thread", ref, skeins, metres: 0 });
const doc = (id: string, name = "Bird") => ({ app: "xbird", id, name, w: 4, h: 4, pal: [], s: "" });
const put = (u: string, kind: "stash" | "project" | "progress", list: unknown[], remove: string[] = []) => items.changeItems(u, kind, items.cleanChanges(kind, { put: list, remove })!);
const rows = (u: string) => db.sql`select kind, id, rev, seq, deleted_at is not null as gone, ref from user_items where user_id = ${u} order by seq`;
const counter = async (u: string) => Number((await db.sql`select seq from user_sync where user_id = ${u}`)[0]?.seq ?? 0);
const patternSeq = async (u: string, id: string) => Number((await db.sql`select seq from patterns where user_id = ${u} and id = ${id}`)[0]!.seq);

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

describe("the counter (§6.1)", () => {
  // (an upsert fires the insert trigger, then the update one: the counter may skip numbers — a pull needs only order)
  it("every write through today's routes takes the user's next seq — inserts, changes, removals; each user their own", async () => {
    await put(u1, "stash", [stash("dmc:310")]);
    const first = await counter(u1);
    await put(u2, "stash", [stash("dmc:1")]);
    await put(u1, "stash", [stash("dmc:310", 2), stash("dmc:321")]);
    await put(u1, "stash", [], ["stash:dmc:321"]);
    const r = await rows(u1);
    expect(r.map((x) => [x.id, x.rev, x.gone])).toEqual([["stash:dmc:310", 2, false], ["stash:dmc:321", 2, true]]);
    expect(Number(r[0]!.seq)).toBeGreaterThan(first);
    expect(Number(r[1]!.seq)).toBe(await counter(u1));
    expect(await counter(u2)).toBe(Number((await rows(u2))[0]!.seq));
  });

  it("a write that's rolled back takes nothing: the counter is raised in the write's own transaction", async () => {
    await put(u1, "stash", [stash("dmc:310")]);
    await db.pg.exec("begin");
    await db.sql`insert into user_items (user_id, kind, id, data) values (${u1}, 'stash', 'stash:dmc:2', '{"ref":"dmc:2"}'::jsonb)`;
    expect(await counter(u1)).toBe(2);
    await db.pg.exec("rollback");
    expect(await counter(u1)).toBe(1);
  });

  it("patterns share the counter; a live-editing heartbeat doesn't move it, a save, pictures or a delete do", async () => {
    await put(u1, "stash", [stash("dmc:310")]);
    const before = await counter(u1);
    expect(await patterns.putPattern(u1, doc("p1") as never)).toMatchObject({ ok: true });
    const saved = await patternSeq(u1, "p1");
    expect(saved).toBeGreaterThan(before);
    await live.claim(u1, "p1", "w1");
    await live.checkIn(u1, "p1", "w1", true);
    await live.release(u1, "p1", "w1");
    await live.leave(u1, "p1", "w1");
    expect(await patternSeq(u1, "p1")).toBe(saved);
    expect(await counter(u1)).toBe(saved);
    await patterns.putPattern(u1, doc("p1", "Bird 2") as never);
    const resaved = await patternSeq(u1, "p1");
    expect(resaved).toBeGreaterThan(saved);
    await db.sql`update patterns set pictures_rev = pictures_rev + 1, refs = '[]'::jsonb where user_id = ${u1} and id = 'p1'`;
    const pictures = await patternSeq(u1, "p1");
    expect(pictures).toBeGreaterThan(resaved);
    await patterns.deletePattern(u1, "p1");
    expect(await patternSeq(u1, "p1")).toBeGreaterThan(pictures);
    expect(await counter(u1)).toBe(await patternSeq(u1, "p1"));
  });
});

describe("tombstones (§7.6)", () => {
  it("a removal is a tombstone: lists don't show it, caps don't count it, putting it again brings it back", async () => {
    await put(u1, "stash", [stash("dmc:310"), stash("dmc:321")]);
    await put(u1, "stash", [], ["stash:dmc:310"]);
    expect((await listed(u1, "stash")).map((x) => x.id)).toEqual(["stash:dmc:321"]);
    expect((await db.sql`select count(*)::int as n from user_items where user_id = ${u1}`)[0]!.n).toBe(2);
    await put(u1, "stash", [stash("dmc:310", 3)]);
    expect((await listed(u1, "stash")).map((x) => x.id).sort()).toEqual(["stash:dmc:310", "stash:dmc:321"]);
  });

  it("removing a project tombstones its progress days with it, each with its own seq", async () => {
    await put(u1, "project", [project("abcd1234")]);
    await put(u1, "progress", [day("abcd1234", "2026-12-01"), day("abcd1234", "2026-12-02")]);
    await put(u1, "project", [], ["project:abcd1234"]);
    const r = await rows(u1);
    expect(r.filter((x) => x.gone).map((x) => x.id).sort()).toEqual(["progress:abcd1234:2026-12-01", "progress:abcd1234:2026-12-02", "project:abcd1234"]);
    const seqs = r.filter((x) => x.gone).map((x) => Number(x.seq)), alive = r.filter((x) => !x.gone).map((x) => Number(x.seq));
    expect(new Set(seqs).size).toBe(3);
    expect(alive).toEqual([]);
    expect(await listed(u1, "progress", "project:abcd1234")).toEqual([]);
  });

  it("a delete is the pattern's next revision: a save made over the one before is refused, not silently restored (B69 H3)", async () => {
    await patterns.putPattern(u1, doc("p1") as never);
    await patterns.deletePattern(u1, "p1");
    expect(await patterns.putPattern(u1, doc("p1") as never, 1)).toEqual({ ok: false, deleted: { rev: 2 } });
    expect(await patterns.listPatterns(u1)).toEqual([]);
    // made over the delete: knowingly brought back
    expect(await patterns.putPattern(u1, doc("p1") as never, 2)).toMatchObject({ ok: true, rev: 3 });
  });

  it("the pull carries a pattern's list entry, and a deleted one's tombstone", async () => {
    await patterns.putPattern(u1, doc("p1") as never);
    await patterns.putPattern(u1, doc("p2") as never);
    await patterns.deletePattern(u1, "p2");
    const page = await sync.pull(u1, 0);
    expect(page.patterns).toMatchObject([{ id: "p1", deleted: false, summary: { id: "p1", w: expect.any(Number), updatedAt: expect.any(Number) } }, { id: "p2", deleted: true, rev: 2 }]);
  });

  it("a deleted pattern is a tombstone too: gone from lists, its document emptied, its versions gone; saved again, it's back", async () => {
    await patterns.putPattern(u1, doc("p1") as never);
    await live.addVersions(u1, "p1", [{ time: 5, reason: "timer", doc: doc("p1") as never }]);
    await patterns.deletePattern(u1, "p1");
    expect(await patterns.listPatterns(u1)).toEqual([]);
    expect(await patterns.getPattern(u1, "p1")).toBeNull();
    expect((await patterns.usage(u1)).patterns).toBe(0);
    const [row] = await db.sql`select doc, deleted_at from patterns where user_id = ${u1} and id = 'p1'`;
    expect([row!.doc, !!row!.deleted_at]).toEqual([{}, true]);
    expect(await db.sql`select 1 from pattern_versions where user_id = ${u1}`).toEqual([]);
    expect(await patterns.putPattern(u1, doc("p1") as never)).toMatchObject({ ok: true });
    expect((await patterns.listPatterns(u1)).map((p) => p.id)).toEqual(["p1"]);
  });
});

describe("the generated ref", () => {
  it("is the document's ref, for every kind that has one", async () => {
    await put(u1, "stash", [stash("dmc:310")]);
    await put(u1, "project", [project("abcd1234")]);
    expect((await rows(u1)).map((r) => [r.kind, r.ref])).toEqual([["stash", "dmc:310"], ["project", null]]);
  });
});
