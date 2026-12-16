import { describe, expect, it } from "vitest";
import { ITEM_KINDS, type ItemKindId } from "./items";
import { keepUnknown, fields, MAX_UNKNOWN } from "./unknown";
import { BUILT_IN_PRESETS } from "../presets/presets";

/*
 * I6 (B68 §16.1): an older app never destroys a newer app's fields. For every kind: an item with a field this app
 * doesn't know goes through clean → store (JSON) → read (clean) → a change made the way the pages make it (a spread)
 * → clean again, and the field is still there, unchanged.
 */

const samples: Record<ItemKindId, [item: Record<string, unknown>, change: (x: Record<string, unknown>) => Record<string, unknown>]> = {
  fabric: [{ id: "fabric:own-abcd1234", maker: "Zweigart", line: "Lugana", type: "evenweave", count: 25, code: "101", colourName: "Antique white", look: null }, (x) => ({ ...x, colourName: "White" })],
  stash: [{ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 2, metres: 0 }, (x) => ({ ...x, skeins: 3 })],
  want: [{ id: "want:dmc:310", what: "thread", ref: "dmc:310", unit: "skeins", n: 1, at: 5 }, (x) => ({ ...x, n: 2 })],
  note: [{ id: "note:dmc:310", what: "thread", ref: "dmc:310", text: "for the owl" }, (x) => ({ ...x, text: "for the fox" })],
  price: [{ id: "price:floss:DMC", table: "floss", key: "DMC", value: 40 }, (x) => ({ ...x, value: 45 })],
  project: [{ id: "project:abcd1234", name: "Owl", status: "wish", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, needs: null, created: 1 }, (x) => ({ ...x, status: "active" })],
  progress: [{ id: "progress:abcd1234:2026-12-01", project: "project:abcd1234", day: "2026-12-01", stitches: 120 }, (x) => ({ ...x, stitches: 150 })],
  floss: [{ id: "custom:a", kind: "thread", brand: "Kreinik", code: "032", name: "Pearl", hex: "#EEE8D5" }, (x) => ({ ...x, name: "Pearl 2" })],
  bead: [{ id: "custom:b", kind: "bead", brand: "Toho", code: "11", name: "", hex: "#C0C0C0" }, (x) => ({ ...x, code: "12" })],
  special: [{ id: "own:a", name: "Mine", w: 2, h: 2, lines: [{ x1: 0, y1: 0, x2: 2, y2: 2 }] }, (x) => ({ ...x, name: "Mine 2" })],
  preset: [{ id: "own:a", name: "Beaded", uses: BUILT_IN_PRESETS.simple }, (x) => ({ ...x, name: "Beaded 2" })],
  check: [{ id: "x1", kind: "oxs", app: "Хрестики", marks: { a: { v: "ok" } } }, (x) => ({ ...x, app: "Ruta" })],
  tips: [{ id: "tips", v: 1, since: "2026-01-01", day: null, off: false, offAt: 0, shown: {}, used: {} }, (x) => ({ ...x, off: true })],
};

describe("unknown fields survive an older app (I6)", () => {
  const future = { glow: { level: 3, tags: ["a", "b"] }, laterNote: "from v9" };

  it.each(Object.keys(ITEM_KINDS) as ItemKindId[])("%s", (kind) => {
    const sample = samples[kind];
    expect(sample, `add a sample for "${kind}"`).toBeDefined();
    const [item, change] = sample;
    const clean = ITEM_KINDS[kind].clean as (v: unknown) => Record<string, unknown> | null;
    const first = clean({ ...item, ...future });
    expect(first).not.toBeNull();
    const stored = JSON.parse(JSON.stringify(first));
    const read = clean(stored)!;
    const again = clean(change(read))!;
    expect(again).not.toBeNull();
    expect(again.glow).toEqual(future.glow);
    expect(again.laterNote).toBe(future.laterNote);
  });

  it("known fields are still cleaned, not passed along", () => {
    // a stash entry's note: a note of its own now (core/notes) — dropped, as the fields a thread has no use for
    const x = ITEM_KINDS.stash.clean({ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 2, metres: 0, note: "  n  ", scraps: 2 })!;
    expect(x).toEqual({ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 2, metres: 0 });
    expect(ITEM_KINDS.note.clean({ id: "note:dmc:310", what: "thread", ref: "dmc:310", text: "  n  " })).toEqual({ id: "note:dmc:310", what: "thread", ref: "dmc:310", text: "n" });
    expect(ITEM_KINDS.stash.clean({ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: -1, metres: 0, glow: 1 })).toBeNull();
  });

  it("is bounded: names, count, size, JSON only", () => {
    const known = fields("a");
    expect(keepUnknown({ a: 1, "bad name": 1, __proto__x: 1, f: () => 1, u: undefined, ok: [1] }, { a: 2 }, known)).toEqual({ a: 2, ok: [1] });
    const many = Object.fromEntries(Array.from({ length: MAX_UNKNOWN + 10 }, (_, i) => [`k${i}`, i]));
    expect(Object.keys(keepUnknown(many, {}, known))).toHaveLength(MAX_UNKNOWN);
    expect(keepUnknown({ big: "x".repeat(20_000) }, {}, known)).toEqual({});
    expect(keepUnknown(null, { a: 1 }, known)).toEqual({ a: 1 });
  });
});
