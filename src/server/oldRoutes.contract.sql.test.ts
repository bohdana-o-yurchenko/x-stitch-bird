import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../tests/support/pgliteDb";

/*
 * B68 (§16.2, migration 011): the routes of before — own floss and beads, special stitches, presets, reader checks, tips — answer
 * byte for byte what they answered before their data moved into the records. Each scenario's answers were recorded
 * from the code as it was (src/server/__contracts__/*.json, never edited by hand); after the move they must match.
 * Times (a check's `updated`) are the server's own: kept as "a number", not their value.
 */

const h = vi.hoisted(() => ({ db: null as null | { sql: (s: TemplateStringsArray, ...v: unknown[]) => Promise<Record<string, unknown>[]> } }));
vi.mock("./db", () => ({
  sql: (s: TemplateStringsArray, ...v: unknown[]) => h.db!.sql(s, ...v),
  transaction: async (qs: Promise<unknown>[]) => {
    for (const q of qs) await q;
  },
}));

const threads = await import("./threads");
const specials = await import("./specials");
const presets = await import("./presets");
const checks = await import("./readerChecks");
const tips = await import("./tips");
let db: Awaited<ReturnType<typeof createTestDb>>;

beforeAll(async () => {
  db = await createTestDb();
  h.db = db;
});
afterAll(() => db.close());

const stable = (v: unknown) => JSON.parse(JSON.stringify(v, (k, x) => (k === "updated" && typeof x === "number" ? "a number" : x)));
const tick = () => new Promise((r) => setTimeout(r, 5));

async function scenario(name: string, run: (u: string, other: string) => Promise<unknown[]>) {
  await db.clear();
  const u = await db.user(), other = await db.user();
  const answers = stable(await run(u, other));
  await expect(JSON.stringify(answers, null, 1) + "\n").toMatchFileSnapshot(`./__contracts__/${name}.json`);
}

describe("the routes of before keep their answers (011)", () => {
  it("own floss and beads", () => scenario("threads", async (u, other) => {
    const a = { id: "custom:a", kind: "thread", brand: "Kreinik", code: "032", name: "Pearl", hex: "#eee8d5", series: "Blending Filament" } as const;
    const b = { id: "custom:b", kind: "bead", brand: "Toho", code: "11-21", name: "", hex: "#C0C0C0", series: "Custom" } as const;
    const c = { id: "custom:c", kind: "thread", brand: "Anchor", code: "403", name: "Black", hex: "#000000" } as const;
    const out: unknown[] = [threads.validThread(a, "custom:a"), threads.validThread({ ...a, hex: "nope" }, "custom:a"), threads.validThread(a, "custom:x")];
    await threads.putThread(u, a);
    await threads.putThread(u, b);
    await threads.putThread(u, c);
    await threads.putThread(other, { ...c, id: "custom:o" });
    out.push(await threads.listThreads(u));
    await threads.putThread(u, { ...a, name: "Pearl 2", series: undefined } as never);
    await threads.deleteThread(u, "custom:c");
    out.push(await threads.listThreads(u), await threads.listThreads(other));
    return out;
  }));

  it("special stitches", () => scenario("specials", async (u) => {
    const d = (id: string, name: string) => ({ id, name, w: 2, h: 2, lines: [{ x1: 0, y1: 0, x2: 2, y2: 2 }] });
    const out: unknown[] = [specials.validSpecial(d("own:a", "A"), "own:a"), specials.validSpecial(d("own:a", "A"), "own:b")];
    for (const [id, n] of [["own:a", "Alpha"], ["own:b", "Beta"]] as const) {
      out.push(await specials.putSpecial(u, d(id, n) as never));
      await tick();
    }
    out.push(await specials.listSpecials(u));
    out.push(await specials.putSpecial(u, d("own:a", "Alpha 2") as never));
    await specials.deleteSpecial(u, "own:b");
    out.push(await specials.listSpecials(u));
    return out;
  }));

  it("presets", () => scenario("presets", async (u) => {
    const { BUILT_IN_PRESETS } = await import("@/core/presets/presets");
    const uses = { ...BUILT_IN_PRESETS.simple, materials: { ...BUILT_IN_PRESETS.simple.materials, noBeads: false, beadBrands: ["Mill Hill"], onlyBeadBrand: true } };
    const p = (id: string, name: string) => ({ id, name, uses });
    const out: unknown[] = [presets.validPreset(p("own:a", "  Mine "), "own:a"), presets.validPreset(p("own:a", "Mine"), "own:b")];
    const ok = presets.validPreset(p("own:a", "Mine"), "own:a");
    if (ok) {
      out.push(await presets.putPreset(u, ok));
      await tick();
      out.push(await presets.putPreset(u, { ...ok, id: `${ok.id}2`, name: "Second" }));
      out.push(await presets.listPresets(u));
      await presets.deletePreset(u, ok.id);
      out.push(await presets.listPresets(u));
    }
    return out;
  }));

  it("reader checks", () => scenario("checks", async (u) => {
    const c = (id: string, app: string) => ({ id, kind: "oxs", app, marks: { a1: { v: "ok" }, b2: { v: "issue", note: "lost" } } });
    const out: unknown[] = [checks.validCheck(c("x1", "Хрестики"), "x1"), checks.validCheck({ ...c("x1", "X"), kind: "zzz" }, "x1")];
    out.push(await checks.putCheck(u, c("x1", "  Хрестики ") as never));
    await tick();
    out.push(await checks.putCheck(u, c("x2", "Ruta") as never));
    out.push(await checks.listChecks(u));
    for (let i = 3; i <= 31; i++) out.push(await checks.putCheck(u, c(`x${i}`, `App ${i}`) as never));
    out.push((await checks.listChecks(u)).length);
    out.push(await checks.putCheck(u, c("x2", "Ruta Stitch") as never));
    await checks.deleteCheck(u, "x1");
    out.push((await checks.listChecks(u)).map((x) => [x.id, x.app]).sort());
    return out;
  }));

  it("tips", () => scenario("tips", async (u) => {
    const s = (shown: Record<string, number>, off = false) => ({ v: 1, since: "2026-01-01", day: null, off, offAt: 0, shown, used: {} });
    const out: unknown[] = [await tips.getTips(u), tips.validTipState(s({})), tips.validTipState({ v: 2 })];
    out.push(await tips.putTips(u, s({ a: 5 }) as never));
    out.push(await tips.putTips(u, s({ b: 7 }, true) as never));
    out.push(await tips.getTips(u));
    return out;
  }));
});
