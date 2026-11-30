import { describe, expect, it } from "vitest";
import { at, testEditor } from "../../../tests/support/editorHarness";
import { commitEntry, draftFor } from "./keyEntries";
import { swapRefusal } from "@/core/pattern/swap";

/** Three cells of the active entry in the top row. */
const paintRow = (t: ReturnType<typeof testEditor>) => {
  t.ed.setTool("pencil");
  for (const x of [0, 1, 2]) {
    t.ed.tools.down(at(x, 0));
    t.ed.tools.up(at(x, 0));
  }
};

describe("swapping what an entry on the chart is (SPEC §15.61)", () => {
  it("which kinds swap: placed the same way — in a cell, between cells, a line, a block", () => {
    const { ed, entry } = testEditor();
    const cross = entry({ t: "thread", src: "dmc:310", n: 2, st: "full" });
    const knot = entry({ t: "knot", src: "dmc:310", n: 2 });
    const back = entry({ t: "back", src: "dmc:310", n: 1 });
    const p = ed.doc;
    expect(swapRefusal(p, cross, { t: "bead" })).toBeNull();
    expect(swapRefusal(p, cross, { t: "combo", st: "half" })).toBeNull();
    expect(swapRefusal(p, cross, { t: "bead", st: "point" })).toBe("placement");
    expect(swapRefusal(p, cross, { t: "knot" })).toBe("placement");
    expect(swapRefusal(p, knot, { t: "bead", st: "point" })).toBeNull();
    expect(swapRefusal(p, knot, { t: "combo", st: "point" })).toBeNull();
    expect(swapRefusal(p, knot, { t: "bead" })).toBe("placement");
    expect(swapRefusal(p, back, { t: "special", special: "smyrna1" })).toBe("placement");
  });

  it("a cross on the chart becomes a bead: its cells move to the beads, nothing else changes", () => {
    const t = testEditor();
    const cross = t.entry({ t: "thread", src: "dmc:310", n: 2, st: "full" });
    paintRow(t);
    expect(commitEntry(t.ed, { ...draftFor(t.ed, cross), t: "bead", bead: "bead:00557" }, cross)).toBe(cross);
    const { stitches, beads } = t.ed.doc.layers;
    expect([...stitches.slice(0, 3)]).toEqual([0, 0, 0]);
    expect([...beads.slice(0, 3)]).toEqual([cross, cross, cross]);
    expect(t.ed.doc.key[cross]).toMatchObject({ t: "bead", src: "bead:00557" });
    expect(t.lastToast()).toBe("toasts.entryUpdated");
    // and back to floss + bead: in the stitches again
    expect(commitEntry(t.ed, { ...draftFor(t.ed, cross), t: "combo", thread: "dmc:321" }, cross)).toBe(cross);
    expect([...t.ed.doc.layers.stitches.slice(0, 3)]).toEqual([cross, cross, cross]);
    expect([...t.ed.doc.layers.beads.slice(0, 3)]).toEqual([0, 0, 0]);
    // one undo step each
    t.ed.history.undo();
    t.ed.history.undo();
    expect([...t.ed.doc.layers.stitches.slice(0, 3)]).toEqual([cross, cross, cross]);
    expect(t.ed.doc.key[cross]!.t).toBe("thread");
  });

  it("a half cross sharing its cell with a quarter: becoming a bead, the quarter goes — said how many, undo brings it back", () => {
    const t = testEditor();
    const half = t.entry({ t: "thread", src: "dmc:310", n: 2, st: "half" });
    const other = t.entry({ t: "thread", src: "dmc:321", n: 2, st: "full" });
    t.ed.doc.layers.stitches[0] = half;
    t.ed.doc.layers.partials.set(0, [{ kind: "quarter", corner: 0, k: other }]);
    t.ed.changed();
    expect(commitEntry(t.ed, { ...draftFor(t.ed, half), t: "bead", bead: "bead:00557" }, half)).toBe(half);
    expect(t.ed.doc.layers.partials.size).toBe(0);
    expect(t.ed.doc.layers.beads[0]).toBe(half);
    expect(t.lastToast()).toBe("toasts.swappedCleared");
    t.ed.history.undo();
    expect(t.ed.doc.layers.partials.get(0)).toHaveLength(1);
    expect(t.ed.doc.layers.stitches[0]).toBe(half);
  });

  it("a cross also used for ¾, ¼ or petites stays floss", () => {
    const t = testEditor();
    const cross = t.entry({ t: "thread", src: "dmc:310", n: 2, st: "full" });
    t.ed.doc.layers.partials.set(4, [{ kind: "petite", corner: 0, k: cross }]);
    t.ed.changed();
    expect(commitEntry(t.ed, { ...draftFor(t.ed, cross), t: "bead" }, cross)).toBeNull();
    expect(t.lastToast()).toBe("keyDialog.partialsLocked");
    expect(commitEntry(t.ed, { ...draftFor(t.ed, cross), t: "combo" }, cross)).toBeNull();
  });

  it("a French knot becomes a bead between cells, in place; not a bead in a cell", () => {
    const t = testEditor();
    const knot = t.entry({ t: "knot", src: "dmc:310", n: 2, wraps: 2 });
    t.ed.doc.layers.knots.push({ x: 2, y: 3, k: knot });
    t.ed.changed();
    expect(commitEntry(t.ed, { ...draftFor(t.ed, knot), t: "bead", st: "full" }, knot)).toBeNull();
    expect(t.lastToast()).toBe("keyDialog.typeLocked");
    expect(commitEntry(t.ed, { ...draftFor(t.ed, knot), t: "bead", st: "point", bead: "bead:00557" }, knot)).toBe(knot);
    expect(t.ed.doc.key[knot]).toMatchObject({ t: "bead", st: "point" });
    expect(t.ed.doc.layers.knots).toEqual([{ x: 2, y: 3, k: knot }]);
  });

  it("replace in a selection: a cross becomes a bead only there; ¾ keep their cross", () => {
    const t = testEditor();
    const cross = t.entry({ t: "thread", src: "dmc:310", n: 2, st: "full" });
    const bead = t.entry({ t: "bead", src: "bead:00557" });
    t.ed.setActiveEntry(cross);
    paintRow(t);
    t.ed.doc.layers.partials.set(10, [{ kind: "threeQuarter", corner: 0, k: cross }]);
    t.ed.changed();
    t.ed.selection.selectRect({ x: 0, y: 0, w: 2, h: 2 }, false);
    t.ed.selection.replaceKey(cross, bead);
    const { stitches, beads, partials } = t.ed.doc.layers;
    expect([...beads.slice(0, 3)]).toEqual([bead, bead, 0]);
    expect([...stitches.slice(0, 3)]).toEqual([0, 0, cross]);
    expect(partials.get(10)![0]!.k).toBe(cross);
    expect(t.lastToast()).toBe("toasts.partialsKept");
  });

  it("replace in a selection: a special stitch takes the other one's drawing", () => {
    const t = testEditor();
    const a = t.entry({ t: "special", src: "dmc:310", n: 2, special: "smyrna2" });
    const b = t.entry({ t: "special", src: "dmc:321", n: 2, special: "rhodes" });
    t.ed.doc.layers.specials.push({ x: 0, y: 0, w: 2, h: 2, def: "smyrna2", k: a });
    t.ed.changed();
    t.ed.selection.selectRect({ x: 0, y: 0, w: 3, h: 3 }, false);
    t.ed.selection.replaceKey(a, b);
    expect(t.ed.doc.layers.specials).toEqual([{ x: 0, y: 0, w: 2, h: 2, def: "rhodes", k: b }]);
  });
});
