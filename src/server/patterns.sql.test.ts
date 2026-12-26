import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { serializePattern, type PatternFile } from "@/core/formats/json/serialize";
import { createPattern } from "@/core/pattern/createPattern";
import { addEntry } from "@/core/pattern/keyEntries";
import { ALL_SYMBOLS } from "@/core/symbols/symbols";
import { createTestDb, fakeBucket } from "../../tests/support/pgliteDb";

const h = vi.hoisted(() => ({ db: null as null | { sql: (s: TemplateStringsArray, ...v: unknown[]) => Promise<Record<string, unknown>[]> }, bucket: null as unknown, max: 3 }));
vi.mock("./db", () => ({ sql: (s: TemplateStringsArray, ...v: unknown[]) => h.db!.sql(s, ...v) }));
vi.mock("./storage", () => ({ assets: new Proxy({}, { get: (_t, k) => (h.bucket as Record<string, unknown>)[k as string] }) }));
vi.mock("@/core/access/access", async (orig) => ({ ...(await orig<typeof import("@/core/access/access")>()), PLAN_LIMITS: { free: { get patterns() { return h.max; }, photos: 1000, versions: 25 * 1024 * 1024 }, pro: { patterns: 100, photos: 5000, versions: 25 * 1024 * 1024 } } }));

const patterns = await import("./patterns");

let db: Awaited<ReturnType<typeof createTestDb>>, bucket: ReturnType<typeof fakeBucket>, u1: string, u2: string;
const file = (id: string, name = id, stitched = 0): PatternFile => {
  const p = createPattern(5, 5, name);
  p.id = id;
  const k = addEntry(p, { t: "thread", src: "dmc:310", n: 2, st: "full" }, ALL_SYMBOLS);
  for (let i = 0; i < stitched; i++) p.layers.stitches[i] = k;
  return serializePattern(p);
};

beforeAll(async () => {
  db = await createTestDb();
  h.db = db;
});
afterAll(() => db.close());
beforeEach(async () => {
  await db.clear();
  bucket = fakeBucket();
  h.bucket = bucket;
  h.max = 3;
  u1 = await db.user();
  u2 = await db.user();
});

describe("saving over a revision", () => {
  it("a new pattern is revision 1; each save after it names the one it was made over and moves it on", async () => {
    expect(await patterns.putPattern(u1, file("a"))).toMatchObject({ ok: true, rev: 1 });
    expect(await patterns.putPattern(u1, file("a", "A2"), 1)).toMatchObject({ ok: true, rev: 2 });
    expect((await patterns.getPattern(u1, "a"))!.doc.name).toBe("A2");
    expect((await patterns.getPattern(u1, "a"))!.rev).toBe(2);
  });

  it("made over an older revision it is refused, with the account's copy, and nothing is overwritten", async () => {
    await patterns.putPattern(u1, file("a", "first"));
    await patterns.putPattern(u1, file("a", "second"), 1);
    const r = await patterns.putPattern(u1, file("a", "stale"), 1);
    expect(r).toMatchObject({ ok: false, current: { rev: 2 } });
    expect((r as { current: { doc: PatternFile } }).current.doc.name).toBe("second");
    expect((await patterns.getPattern(u1, "a"))!.doc.name).toBe("second");
  });

  it("a refusal and a read say when the account's copy was saved (redesign L10)", async () => {
    await patterns.putPattern(u1, file("a", "first"));
    const saved = await patterns.putPattern(u1, file("a", "second"), 1);
    const at = (saved as { updatedAt: number }).updatedAt;
    expect(Math.abs(Date.now() - at)).toBeLessThan(5000);
    expect(await patterns.putPattern(u1, file("a", "stale"), 1)).toMatchObject({ ok: false, current: { rev: 2, updatedAt: at } });
    expect(await patterns.getPattern(u1, "a")).toMatchObject({ rev: 2, updatedAt: at });
  });

  it("made over a revision from the future is refused too", async () => {
    await patterns.putPattern(u1, file("a"));
    expect(await patterns.putPattern(u1, file("a", "x"), 9)).toMatchObject({ ok: false });
  });

  it("without a base (an older app) it always saves", async () => {
    await patterns.putPattern(u1, file("a"));
    await patterns.putPattern(u1, file("a", "x"), 1);
    expect(await patterns.putPattern(u1, file("a", "old app"))).toMatchObject({ ok: true, rev: 3 });
  });

  it("the window that saves keeps (or takes) the editing", async () => {
    await patterns.putPattern(u1, file("a"), undefined, "win-aaaaaaaa");
    expect((await db.sql`select editor from patterns where id = 'a'`)[0]!.editor).toBe("win-aaaaaaaa");
    await patterns.putPattern(u1, file("a", "x"), undefined, "win-bbbbbbbb");
    expect((await db.sql`select editor from patterns where id = 'a'`)[0]!.editor).toBe("win-bbbbbbbb");
    await patterns.putPattern(u1, file("a", "y"));
    expect((await db.sql`select editor from patterns where id = 'a'`)[0]!.editor).toBe("win-bbbbbbbb");
  });

  it("keeps the small columns and the figures of the file for the list", async () => {
    await patterns.putPattern(u1, { ...file("a", "Bird", 4), meta: { designer: "A. Designer" } });
    const [s] = await patterns.listPatterns(u1);
    expect(s).toMatchObject({ id: "a", name: "Bird", w: 5, h: 5, designer: "A. Designer", hasPreview: false });
    expect(s!.details).toMatchObject({ colours: 1, stitches: 4, versions: 0, photos: { count: 0, bytes: 0 } });
    expect(s!.details!.bytes).toBeGreaterThan(100);
  });
});

describe("the account's room for patterns (SPEC §15.35)", () => {
  it("a new pattern is refused once the account has its most; ones it has can still be changed", async () => {
    for (const id of ["a", "b", "c"]) await patterns.putPattern(u1, file(id));
    expect(await patterns.putPattern(u1, file("d"))).toEqual({ ok: false, limit: 3 });
    expect(await patterns.putPattern(u1, file("a", "changed"), 1)).toMatchObject({ ok: true });
    expect((await patterns.usage(u1))).toEqual({ patterns: 3, maxPatterns: 3 });
  });

  it("a Pro account has the Pro room; once its plan has ended, the free room again (SPEC §15.68)", async () => {
    for (const id of ["a", "b", "c"]) await patterns.putPattern(u1, file(id));
    await db.sql`insert into account_plans (user_id, plan) values (${u1}, 'pro')`;
    expect(await patterns.putPattern(u1, file("d"))).toMatchObject({ ok: true });
    expect((await patterns.usage(u1)).maxPatterns).toBe(100);
    await db.sql`update account_plans set until = now() - interval '1 day' where user_id = ${u1}`;
    expect(await patterns.putPattern(u1, file("e"))).toEqual({ ok: false, limit: 3 });
  });

  it("room is each account's own, and room comes back when a pattern is deleted", async () => {
    for (const id of ["a", "b", "c"]) await patterns.putPattern(u1, file(id));
    expect(await patterns.putPattern(u2, file("a"))).toMatchObject({ ok: true });
    await patterns.deletePattern(u1, "c");
    expect(await patterns.putPattern(u1, file("d"))).toMatchObject({ ok: true });
  });
});

describe("one account never sees another's", () => {
  it("the same pattern id is two patterns; list, read and delete only reach one's own", async () => {
    await patterns.putPattern(u1, file("same", "mine"));
    await patterns.putPattern(u2, file("same", "theirs"));
    expect((await patterns.getPattern(u1, "same"))!.doc.name).toBe("mine");
    expect((await patterns.listPatterns(u2)).map((p) => p.name)).toEqual(["theirs"]);
    await patterns.deletePattern(u1, "same");
    expect(await patterns.getPattern(u1, "same")).toBeNull();
    expect((await patterns.getPattern(u2, "same"))!.doc.name).toBe("theirs");
  });

  it("a preview can't be put on, or looked up for, someone else's pattern", async () => {
    await patterns.putPattern(u1, file("a"));
    expect(await patterns.putPreview(u2, "a", new Uint8Array([1]))).toBe(false);
    expect(await patterns.previewUrl(u2, "a")).toBeNull();
    expect(bucket.files.size).toBe(0);
  });
});

describe("previews and deleting", () => {
  it("a preview is stored under the account's own folder and linked; a pattern without one has none", async () => {
    await patterns.putPattern(u1, file("a b"));
    expect(await patterns.previewUrl(u1, "a b")).toBeNull();
    expect(await patterns.putPreview(u1, "a b", new Uint8Array([137, 80, 78, 71]))).toBe(true);
    // named by its content (B68 §19 W4): a new picture, a new name — the old one goes
    expect([...bucket.files.keys()]).toEqual([expect.stringMatching(new RegExp(`^users/${u1}/previews/a%20b\\.[0-9a-f]{12}\\.png$`))]);
    expect(await patterns.previewUrl(u1, "a b")).toContain(`users/${u1}/previews/`);
    const listed = (await patterns.listPatterns(u1))[0]!;
    expect(listed.hasPreview).toBe(true);
    expect(listed.previewVersion).toMatch(/^[0-9a-f]{12}$/);
    expect(await patterns.previewOf(u1, "a b")).toEqual({ key: [...bucket.files.keys()][0], version: listed.previewVersion });
    await patterns.putPreview(u1, "a b", new Uint8Array([137, 80, 78, 71, 1]));
    expect(bucket.files.size).toBe(1);
    expect((await patterns.listPatterns(u1))[0]!.previewVersion).not.toBe(listed.previewVersion);
  });

  it("deleting takes the row, its versions and its preview, and nobody else's", async () => {
    await patterns.putPattern(u1, file("a"));
    await patterns.putPattern(u1, file("b"));
    await patterns.putPreview(u1, "a", new Uint8Array([1]));
    await db.sql`insert into pattern_versions (user_id, pattern_id, time, reason, doc) values (${u1}, 'a', 1, 'r', ${new Uint8Array([1])})`;
    await patterns.deletePattern(u1, "a");
    expect((await patterns.listPatterns(u1)).map((p) => p.id)).toEqual(["b"]);
    expect(bucket.files.size).toBe(0);
    expect(await db.sql`select 1 from pattern_versions`).toHaveLength(0);
  });

  it("deleting one that isn't there is quiet", async () => {
    await expect(patterns.deletePattern(u1, "nope")).resolves.toBeUndefined();
  });
});

describe("a pattern saved before figures were kept", () => {
  it("a save keeps its figures and header; listing gives them and never writes", async () => {
    await patterns.putPattern(u1, file("a", "Old", 3));
    const [s] = await patterns.listPatterns(u1);
    expect(s!.details).toMatchObject({ stitches: 3 });
    expect(s!.header).toMatchObject({ name: "Old", stats: { stitches: 3 }, colourIds: expect.any(Array) });
    // light in the list; the uses on their own
    expect(s!.header).not.toHaveProperty("uses");
    expect(await patterns.getHeader(u1, "a")).toMatchObject({ name: "Old", uses: expect.any(Array) });
    await db.sql`update patterns set stats = null, header = null where id = 'a'`;
    const before = (await db.sql`select seq from patterns where id = 'a'`)[0]!.seq;
    expect((await patterns.listPatterns(u1))[0]!.details).toBeUndefined();
    expect((await db.sql`select seq, stats from patterns where id = 'a'`)[0]).toEqual({ seq: before, stats: null });
  });

  it("the one-off backfill fills them in, a batch at a time; run again, it changes nothing", async () => {
    for (const id of ["a", "b", "c"]) await patterns.putPattern(u1, file(id, id, 2));
    await db.sql`update patterns set stats = null, header = null`;
    expect(await patterns.backfillHeaders(2)).toEqual({ filled: 2, left: 1 });
    expect(await patterns.backfillHeaders(2)).toEqual({ filled: 1, left: 0 });
    const filled = await db.sql`select id, seq, stats, header from patterns order by id`;
    expect(filled.every((r) => (r.stats as { stitches: number }).stitches === 2 && (r.header as { name: string }).name === r.id)).toBe(true);
    expect(await patterns.backfillHeaders(2)).toEqual({ filled: 0, left: 0 });
    expect(await db.sql`select id, seq, stats, header from patterns order by id`).toEqual(filled);
  });

  it("one that can't be read has no figures, and listing still works; the backfill doesn't try it again", async () => {
    await patterns.putPattern(u1, file("a"));
    await db.sql`update patterns set stats = null, header = null, doc = '{"app":"stitchwork","id":"a","name":"x","w":5,"h":5,"xbird":99}'::jsonb where id = 'a'`;
    const [s] = await patterns.listPatterns(u1);
    expect(s).toMatchObject({ id: "a" });
    expect(s!.details).toBeUndefined();
    expect(await patterns.backfillHeaders()).toEqual({ filled: 1, left: 0 });
    expect(await patterns.backfillHeaders()).toEqual({ filled: 0, left: 0 });
  });
});
