import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../tests/support/pgliteDb";

/* B68 step A (§16.2): the records engine's server — pushes over a base rev, resends applied once (I4), the pull. */

const h = vi.hoisted(() => ({ db: null as null | { sql: (s: TemplateStringsArray, ...v: unknown[]) => Promise<Record<string, unknown>[]> } }));
vi.mock("./db", () => ({
  sql: (s: TemplateStringsArray, ...v: unknown[]) => h.db!.sql(s, ...v),
  transaction: async (qs: Promise<unknown>[]) => {
    for (const q of qs) await q;
  },
}));
vi.mock("./storage", () => ({ assets: { delete: async () => {}, upload: async () => {}, url: () => "" } }));
vi.mock("./access", async (orig) => ({ ...(await orig<typeof import("./access")>()), planOf: async () => "pro", limitsOf: async () => ({ versions: 1e9, photos: 1e12 }) }));
vi.mock("@/core/items/items", async (orig) => {
  const m = await orig<typeof import("@/core/items/items")>();
  return { ...m, itemKind: (k: "want") => (k === "want" ? { ...m.ITEM_KINDS.want, max: 2 } : m.itemKind(k)) };
});

const sync = await import("./sync");
const patterns = await import("./patterns");
let db: Awaited<ReturnType<typeof createTestDb>>, u: string;

const t = (ref: string, skeins = 1) => ({ id: `stash:${ref}`, what: "thread", ref, skeins, metres: 0 });
const tok = (changeId: string, clientId = "laptop", schema: number | null = 1) => ({ clientId, changeId, appVersion: "2.6.0", schema });
const push = (id: string, data: object | null, base: number, token = tok(`c${Math.random()}`)) => sync.pushItem(u, "stash", `stash:${id}`, data as never, base, token);

beforeAll(async () => {
  db = await createTestDb();
  h.db = db;
});
afterAll(() => db.close());
beforeEach(async () => {
  await db.clear();
  u = await db.user();
});

describe("a push over a base rev", () => {
  it("a new item over 0; a change over its rev; each answer the stored record, with the token", async () => {
    const a = await push("dmc:310", t("dmc:310"), 0, tok("c1"));
    expect(a).toMatchObject({ ok: true, record: { kind: "stash", id: "stash:dmc:310", rev: 1, v: 1, deleted: false, changedBy: "laptop", changeId: "c1", appVersion: "2.6.0", data: t("dmc:310") } });
    const b = await push("dmc:310", t("dmc:310", 2), 1, tok("c2"));
    expect(b).toMatchObject({ ok: true, record: { rev: 2, data: { skeins: 2 } } });
  });

  it("over a stale rev: conflict, with the server's copy — changed, or deleted", async () => {
    await push("dmc:310", t("dmc:310"), 0);
    await push("dmc:310", t("dmc:310", 2), 1);
    expect(await push("dmc:310", t("dmc:310", 5), 1)).toMatchObject({ ok: false, error: "conflict", record: { rev: 2, data: { skeins: 2 } } });
    expect(await push("dmc:310", t("dmc:310"), 0)).toMatchObject({ ok: false, error: "conflict", record: { rev: 2 } });
    await push("dmc:310", null, 2);
    expect(await push("dmc:310", t("dmc:310", 9), 2)).toMatchObject({ ok: false, error: "conflict", record: { rev: 3, deleted: true, data: null } });
    // restored over the tombstone's rev
    expect(await push("dmc:310", t("dmc:310", 9), 3)).toMatchObject({ ok: true, record: { rev: 4, deleted: false, data: { skeins: 9 } } });
  });

  it("the same change sent twice is applied once — even after another device wrote over it (I4, A6)", async () => {
    await push("dmc:310", t("dmc:310"), 0, tok("c1"));
    const first = await push("dmc:310", t("dmc:310", 0.5 as never), 1, tok("take"));
    expect(first).toMatchObject({ ok: true, record: { rev: 2 } });
    // the answer was lost; the phone writes in between; the laptop sends the same change again
    await push("dmc:310", t("dmc:310", 7), 2, tok("phone1", "phone"));
    const again = await push("dmc:310", t("dmc:310", 0.5 as never), 1, tok("take"));
    expect(again).toMatchObject({ ok: true, record: { rev: 3, data: { skeins: 7 }, changedBy: "phone" } });
    expect((await db.sql`select rev from user_items where id = 'stash:dmc:310'`)[0]!.rev).toBe(3);
  });

  it("a push carrying several changes remembers each: a resend of any of them is known", async () => {
    await sync.pushItem(u, "stash", "stash:dmc:9", t("dmc:9", 3) as never, 0, { ...tok("c3"), changeIds: ["c1", "c2", "c3"] });
    const r = (await sync.pull(u, 0)).records[0]!;
    expect(r.recent).toEqual(["c3", "c2", "c1"]);
    expect(await sync.pushItem(u, "stash", "stash:dmc:9", t("dmc:9", 9) as never, 0, { ...tok("c2"), changeIds: ["c1", "c2"] })).toMatchObject({ ok: true, record: { rev: 1, data: { skeins: 3 } } });
  });

  it("a removal is a tombstone over the rev; removing what isn't there: gone; removed twice: the tombstone", async () => {
    expect(await push("dmc:1", null, 0)).toMatchObject({ ok: false, error: "gone" });
    await push("dmc:1", t("dmc:1"), 0);
    expect(await push("dmc:1", null, 1)).toMatchObject({ ok: true, record: { rev: 2, deleted: true, data: null } });
    expect(await push("dmc:1", null, 2)).toMatchObject({ ok: true, record: { rev: 2, deleted: true } });
  });

  it("an item from a newer app isn't written over by an older one: update_app; an app from before (no schema) still writes", async () => {
    await push("dmc:1", t("dmc:1"), 0, tok("n1", "laptop", 3));
    expect(await push("dmc:1", t("dmc:1", 2), 1, tok("o1", "old", 1))).toMatchObject({ ok: false, error: "update_app", record: { v: 3 } });
    expect(await push("dmc:1", t("dmc:1", 2), 1, tok("o2", "old", null))).toMatchObject({ ok: true, record: { rev: 2, v: 3 } });
  });

  it("a new one over the kind's cap: too_many; tombstones don't count", async () => {
    const w = (ref: string) => ({ id: `want:${ref}`, what: "thread", ref, unit: "skeins", n: 1, at: 1 });
    const pw = (ref: string, data: object | null, base: number) => sync.pushItem(u, "want", `want:${ref}`, data as never, base, tok(`c${ref}${base}`));
    await pw("a", w("a"), 0);
    await pw("b", w("b"), 0);
    expect(await pw("c", w("c"), 0)).toEqual({ ok: false, error: "too_many" });
    await pw("a", null, 1);
    expect(await pw("c", w("c"), 0)).toMatchObject({ ok: true });
  });

  it("removing a project tombstones its progress days with it", async () => {
    const p = { id: "project:abcd1234", name: "Owl", status: "wish", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, needs: null, created: 1 };
    await sync.pushItem(u, "project", p.id, p, 0, tok("p1"));
    await sync.pushItem(u, "progress", "progress:abcd1234:2026-12-01", { id: "progress:abcd1234:2026-12-01", project: p.id, day: "2026-12-01", stitches: 5 } as never, 0, tok("d1"));
    await sync.pushItem(u, "project", p.id, null, 1, tok("p2"));
    expect((await db.sql`select id from user_items where deleted_at is not null order by id`).map((r) => r.id)).toEqual(["progress:abcd1234:2026-12-01", "project:abcd1234"]);
  });
});

describe("the pull", () => {
  it("every row changed since the cursor, in seq order — records and pattern headers, tombstones too", async () => {
    await push("dmc:1", t("dmc:1"), 0);
    await patterns.putPattern(u, { app: "xbird", id: "p1", name: "Bird", w: 4, h: 4, pal: [], s: "" } as never);
    await push("dmc:2", t("dmc:2"), 0);
    await push("dmc:1", null, 1);
    const all = await sync.pull(u, 0);
    expect(all.records.map((r) => [r.id, r.deleted])).toEqual([["stash:dmc:2", false], ["stash:dmc:1", true]]);
    expect(all.patterns).toEqual([expect.objectContaining({ id: "p1", rev: 1, deleted: false, header: expect.objectContaining({ name: "Bird", w: 4 }) })]);
    expect(all.more).toBe(false);
    const seqs = [...all.records, ...all.patterns].map((r) => r.seq).sort((a, b) => a - b);
    expect(all.next).toBe(seqs[seqs.length - 1]);
    // nothing new since: empty, the cursor where it was
    expect(await sync.pull(u, all.next)).toEqual({ records: [], patterns: [], next: all.next, more: false, devices: {}, seen: {} });
    // a row changed five times while away comes down once, in its latest state
    for (let i = 2; i <= 6; i++) await push("dmc:2", t("dmc:2", i), i - 1);
    const later = await sync.pull(u, all.next);
    expect(later.records.map((r) => [r.id, r.rev, (r.data as unknown as { skeins: number }).skeins])).toEqual([["stash:dmc:2", 6, 6]]);
  });

  it("pages: at most `limit` rows, `more` till the last; together, every row once", async () => {
    for (let i = 0; i < 7; i++) await push(`dmc:${i}`, t(`dmc:${i}`), 0);
    const seen: string[] = [];
    let cursor = 0, pages = 0;
    for (;;) {
      const p = await sync.pull(u, cursor, 3);
      pages++;
      seen.push(...p.records.map((r) => r.id));
      cursor = p.next;
      if (!p.more) break;
    }
    expect(pages).toBe(3);
    expect(seen.sort()).toEqual(Array.from({ length: 7 }, (_, i) => `stash:dmc:${i}`).sort());
  });

  it("below the purge horizon: reset — read everything again", async () => {
    await push("dmc:1", t("dmc:1"), 0);
    await push("dmc:1", null, 1);
    const cursor = (await sync.pull(u, 0)).next;
    await push("dmc:2", t("dmc:2"), 0);
    // the tombstone, 100 days old (backdated without a new seq)
    await db.pg.exec("alter table user_items disable trigger user_items_stamp");
    await db.sql`update user_items set deleted_at = now() - interval '100 days' where id = 'stash:dmc:1'`;
    await db.pg.exec("alter table user_items enable trigger user_items_stamp");
    await sync.purgeTombstones(u);
    expect(await sync.pull(u, cursor - 1)).toMatchObject({ reset: true });
    expect((await sync.pull(u, 0)).records.map((r) => r.id)).toEqual(["stash:dmc:2"]);
    expect(await sync.pull(u, cursor)).toMatchObject({ records: [{ id: "stash:dmc:2" }] });
  });

  it("a device that pulls is remembered with its label and what it had not sent", async () => {
    await sync.seenDevice(u, "c-1", "Mac · Chrome", 3);
    await sync.seenDevice(u, "c-1", "Mac · Chrome", 0);
    expect(await db.sql`select client_id, label, pending from user_devices where user_id = ${u}`).toEqual([{ client_id: "c-1", label: "Mac · Chrome", pending: 0 }]);
  });
});

describe("the manifest", () => {
  it("counts by phase, and the patterns of projects in progress", async () => {
    await push("dmc:1", t("dmc:1"), 0);
    await patterns.putPattern(u, { app: "xbird", id: "p1", name: "Bird", w: 4, h: 4, pal: [], s: "" } as never);
    const p = { id: "project:abcd1234", name: "Owl", patternId: "p1", status: "active", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, needs: null, created: 1 };
    await sync.pushItem(u, "project", p.id, p, 0, tok("p1"));
    const m = await sync.manifest(u);
    expect(m).toMatchObject({ records: { n: 2 }, patterns: { n: 1 }, pictures: { n: 0, bytes: 0 }, inProgress: ["p1"], recent: ["p1"] });
    expect(m.seq).toBeGreaterThan(0);
  });
});

describe("documents in batches (§15.8)", () => {
  it("as many as fit in ~2 MB, in the order asked; the rest later, one too big alone, unknown ones missing", async () => {
    const big = (id: string, kb: number) => ({ app: "xbird", id, name: id, w: 4, h: 4, pal: [], s: "", meta: { notes: "x".repeat(kb * 1000) } });
    await patterns.putPattern(u, big("a", 900) as never);
    await patterns.putPattern(u, big("b", 900) as never);
    await patterns.putPattern(u, big("c", 900) as never);
    await patterns.putPattern(u, big("huge", 2100) as never);
    const r = await patterns.getPatterns(u, ["a", "huge", "b", "c", "nope"]);
    expect(r.docs.map((d) => [d.id, d.rev])).toEqual([["a", 1], ["b", 1]]);
    expect(r.docs.reduce((n, d) => n + JSON.stringify(d.doc).length, 0)).toBeLessThan(patterns.BATCH_BYTES);
    expect([r.later, r.single, r.missing]).toEqual([["c"], ["huge"], ["nope"]]);
  });
});
