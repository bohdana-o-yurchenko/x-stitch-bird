import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../../tests/support/pgliteDb";

/*
 * B69 M10: what the sync routes take and answer, held still — an installed app from before a release goes on sending
 * and reading these. Records as the first synced app writes them (no newer optional field) are accepted, and the
 * answers keep their shape. A change that fails here breaks older apps (.claude/skills/release/RELEASING.md).
 */

const h = vi.hoisted(() => ({ user: "", db: null as null | { sql: (s: TemplateStringsArray, ...v: unknown[]) => Promise<Record<string, unknown>[]> } }));
vi.mock("@/server/db", () => ({
  sql: (s: TemplateStringsArray, ...v: unknown[]) => h.db!.sql(s, ...v),
  transaction: async (qs: Promise<unknown>[]) => {
    for (const q of qs) await q;
  },
}));
vi.mock("@/server/storage", () => ({ assets: { delete: async () => {}, upload: async () => {}, url: () => "" } }));
vi.mock("@/server/auth", () => ({ currentUserId: async () => h.user, currentUser: async () => ({ id: h.user }) }));
vi.mock("@/server/access", async (orig) => ({ ...(await orig<typeof import("@/server/access")>()), planOf: async () => "pro", limitsOf: async () => ({ versions: 1e9, photos: 1e12 }), levelOf: async () => "use" }));
vi.mock("@/server/itemsRoute", async (orig) => ({ ...(await orig<typeof import("@/server/itemsRoute")>()), itemsGate: async (kind: string) => ({ user: h.user, kind }) }));

const item = await import("./items/[kind]/[id]/route");
const pull = await import("./sync/pull/route");
const patterns = await import("@/server/patterns");

let db: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => {
  db = await createTestDb();
  h.db = db;
});
afterAll(() => db.close());
beforeEach(async () => {
  await db.clear();
  h.user = await db.user();
});

const RECORDS = {
  stash: { id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 1, metres: 0 },
  want: { id: "want:dmc:310", what: "thread", ref: "dmc:310", unit: "skeins", n: 1, at: 1 },
  price: { id: "price:currency", currency: "EUR" },
  project: { id: "project:k7m2x9qa", name: "Storks", status: "planned", fabric: { from: "stash" }, sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, created: 1 },
  progress: { id: "progress:k7m2x9qa:2026-12-01", project: "project:k7m2x9qa", day: "2026-12-01", stitches: 10 },
  floss: { id: "custom:a", kind: "thread", brand: "Anchor", code: "403", name: "Black", hex: "#000000" },
  bead: { id: "custom:b", kind: "bead", brand: "Toho", code: "21", name: "", hex: "#C0C0C0" },
};

const headers = { "x-client-id": "c-old", "x-schema": "1", "x-change-id": "ch-1", "x-app-version": "2.6.0" };
const send = (method: "PUT" | "DELETE", kind: string, id: string, base: number, body?: unknown, change = "ch-1") =>
  item[method](new Request(`http://x/api/items/${kind}/${id}`, { method, headers: { ...headers, "x-change-id": change, "x-base-rev": String(base) }, ...(body ? { body: JSON.stringify(body) } : {}) }) as never, { params: Promise.resolve({ kind, id }) });
const pulled = async (since = 0) => (await pull.GET(new Request(`http://x/api/sync/pull?since=${since}`, { headers }) as never)).json();

// `updatedAt` joined on 26 Dec 2026 (redesign L9): optional, an app from before it reads the rest and passes it by
const RECORD_KEYS = ["appVersion", "changeId", "changedBy", "data", "deleted", "id", "kind", "parent", "recent", "rev", "seq", "updatedAt", "v"];

describe("the sync routes' contract", () => {
  it.each(Object.entries(RECORDS))("a %s record of the first synced app is stored and comes back whole", async (kind, record) => {
    const res = await send("PUT", kind, record.id, 0, record);
    expect(res.status).toBe(200);
    const stored = await res.json();
    expect(Object.keys(stored).sort()).toEqual(RECORD_KEYS);
    expect(stored).toMatchObject({ kind, id: record.id, v: 1, rev: 1, deleted: false, data: record });
  });

  it("a refusal is a code; a conflict carries the stored record; a removal is a tombstone", async () => {
    await send("PUT", "stash", RECORDS.stash.id, 0, RECORDS.stash);
    const stale = await send("PUT", "stash", RECORDS.stash.id, 0, RECORDS.stash, "ch-2");
    expect(stale.status).toBe(409);
    expect(await stale.json()).toMatchObject({ error: "conflict", record: { rev: 1 } });
    const gone = await send("DELETE", "stash", RECORDS.stash.id, 1, undefined, "ch-3");
    expect(await gone.json()).toMatchObject({ deleted: true, data: null, rev: 2 });
  });

  it("when an item was last changed comes with it — in a push's answer, a conflict, a tombstone, a pull — and never in its document (redesign L9)", async () => {
    const before = Date.now() - 5000, recent = (t: unknown) => typeof t === "number" && t > before && t < Date.now() + 5000;
    const stored = await (await send("PUT", "stash", RECORDS.stash.id, 0, RECORDS.stash)).json();
    const conflict = await (await send("PUT", "stash", RECORDS.stash.id, 0, RECORDS.stash, "ch-2")).json();
    expect(conflict.record.updatedAt).toBe(stored.updatedAt);
    expect((await pulled()).records[0].updatedAt).toBe(stored.updatedAt);
    const gone = await (await send("DELETE", "stash", RECORDS.stash.id, 1, undefined, "ch-3")).json();
    expect([stored.updatedAt, gone.updatedAt].map(recent)).toEqual([true, true]);
    expect(stored.data).toEqual(RECORDS.stash);
    // the same shape for older apps: nothing asks them to update
    expect(stored.v).toBe(1);
  });

  it("a pull page: records and pattern rows, the cursor, more, the devices", async () => {
    await send("PUT", "stash", RECORDS.stash.id, 0, RECORDS.stash);
    await patterns.putPattern(h.user, { app: "xbird", v: 4, id: "p1", name: "Bird", w: 5, h: 5, count: 14, strands: 2, fabric: "#ffffff", pal: [], blends: {}, combos: {}, customs: {}, s: "", b: "", back: [] } as never);
    const page = await pulled();
    expect(Object.keys(page).sort()).toEqual(["devices", "more", "next", "patterns", "records", "seen", "total"]);
    // a full read says its size (the device's progress); a later pull doesn't
    expect(page.total).toBe(2);
    expect(Object.keys(page.records[0]).sort()).toEqual(RECORD_KEYS);
    expect(Object.keys(page.patterns[0]).sort()).toEqual(["deleted", "header", "id", "rev", "seq", "summary"]);
    expect([page.next, page.more]).toEqual([2, false]);
    expect(await pulled(2)).toMatchObject({ records: [], patterns: [], next: 2, more: false });
    expect(await pulled(2)).not.toHaveProperty("total");
  });
});
