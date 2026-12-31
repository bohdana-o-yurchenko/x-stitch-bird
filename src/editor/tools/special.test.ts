import { describe, expect, it } from "vitest";
import { createPattern } from "@/core/pattern/createPattern";
import { extractFragment, insertFragment } from "@/core/pattern/fragment";
import { ALL_SYMBOLS } from "@/core/symbols/symbols";
import { chartLines } from "@/core/layers/registry";
import { at, point, testEditor } from "../../../tests/support/editorHarness";

function setup(special = "smyrna2") {
  const t = testEditor(12, 10);
  const k = t.entry({ t: "special", src: "dmc:310", n: 2, special });
  t.ed.setTool("pencil");
  return { ...t, k, placed: () => t.ed.doc.layers.specials };
}

describe("placing special stitches", () => {
  it("the draw tools place the active special stitch entry as a block, its middle under the pointer", () => {
    const { ed, placed, k } = setup();
    expect(ed.tools.resolve().id).toBe("special");
    ed.tools.down(at(4, 4));
    ed.tools.up(at(4, 4));
    expect(placed()).toEqual([{ x: 4, y: 4, w: 2, h: 2, def: "smyrna2", k }]);
  });

  it("one click is one undo step", () => {
    const { ed, placed } = setup();
    ed.tools.down(at(4, 4));
    ed.tools.up(at(4, 4));
    ed.history.undo();
    expect(placed()).toEqual([]);
  });

  it("near the edge it stays inside the chart", () => {
    const { ed, placed } = setup();
    ed.tools.down(at(11, 9));
    ed.tools.up(at(11, 9));
    expect(placed()[0]).toMatchObject({ x: 10, y: 8 });
  });

  it("a drag places the next one only where it won't cover the last", () => {
    const { ed, placed } = setup();
    ed.tools.down(at(0, 0));
    ed.tools.move(at(1, 0));
    ed.tools.move(at(2, 0));
    ed.tools.move(at(3, 0));
    ed.tools.move(at(4, 0));
    ed.tools.up(at(4, 0));
    expect(placed().map((s) => s.x)).toEqual([0, 2, 4]);
  });

  it("the same block again keeps the one there, unless overriding", () => {
    const { ed, placed, entry } = setup();
    ed.tools.down(at(4, 4));
    ed.tools.up(at(4, 4));
    const other = entry({ t: "special", src: "dmc:321", n: 1, special: "smyrna2" });
    ed.setTool("pencil");
    ed.tools.down(at(4, 4));
    ed.tools.up(at(4, 4));
    expect(placed()).toHaveLength(1);
    ed.store.setState({ override: true });
    ed.tools.down(at(4, 4));
    ed.tools.up(at(4, 4));
    expect(placed().map((s) => s.k)).toEqual([other]);
  });

  it("mirror mode places its mirror image too", () => {
    const { ed, placed } = setup();
    ed.store.setState({ mirror: "vertical" });
    ed.tools.down(at(1, 4));
    ed.tools.up(at(1, 4));
    expect(placed().map((s) => [s.x, s.y])).toEqual([[1, 4], [9, 4]]);
  });

  it("hovering shows its lines where a click would put them", () => {
    const { ed, k } = setup("smyrna1");
    ed.tools.move(at(2, 3));
    expect(ed.state.overlay.linePreview).toMatchObject({ key: k });
    expect(ed.state.overlay.linePreview!.lines).toHaveLength(4);
    expect(ed.state.overlay.hover).toBeNull();
    ed.tools.leave();
    expect(ed.state.overlay.linePreview).toBeNull();
  });

  it("the eraser takes a whole special stitch; the picker picks its entry", () => {
    const { ed, placed, k, red } = setup();
    ed.tools.down(at(4, 4));
    ed.tools.up(at(4, 4));
    ed.setActiveEntry(red);
    ed.setTool("picker");
    ed.tools.down(at(5, 5, { grid: { x: 5.2, y: 5.4 } }));
    expect(ed.state.activeEntry).toBe(k);
    ed.setTool("eraser");
    ed.tools.down(at(5, 5));
    ed.tools.up(at(5, 5));
    expect(placed()).toEqual([]);
  });

  it("the eraser on one of its lines lights up all of it, as on a backstitch line, and a press takes it whole", () => {
    const { ed, placed, red } = setup();
    ed.tools.down(at(4, 4));
    ed.tools.up(at(4, 4));
    ed.setActiveEntry(red);
    ed.setTool("eraser");
    // on the upright stitch, off the middle
    ed.tools.move(point(5, 4.6));
    expect(ed.state.overlay.eraseHighlight).toHaveLength(4);
    // the same stitch: the same highlight, not a new one on every move
    const first = ed.state.overlay.eraseHighlight;
    ed.tools.move(point(5, 4.7));
    expect(ed.state.overlay.eraseHighlight).toBe(first);
    ed.tools.down(point(5, 4.6));
    ed.tools.up(point(5, 4.6));
    expect(placed()).toEqual([]);
  });

  it("hiding special stitches hides them from the eraser too; hiding backstitch doesn't", () => {
    const { ed, placed } = setup();
    ed.tools.down(at(4, 4));
    ed.tools.up(at(4, 4));
    ed.store.setState({ hiddenGroups: ["specials"] });
    ed.setTool("eraser");
    ed.tools.down(at(5, 5));
    ed.tools.up(at(5, 5));
    expect(placed()).toHaveLength(1);
    ed.store.setState({ hiddenGroups: ["backstitch"] });
    ed.tools.down(at(5, 5));
    ed.tools.up(at(5, 5));
    expect(placed()).toHaveLength(0);
  });

  it("turned with the toolbar (R): the block's sides swap, the lines turn", () => {
    const t = testEditor(12, 10);
    t.ed.doc.specialDefs = { "own:bar": { id: "own:bar", name: "Bar", w: 3, h: 1, lines: [{ x1: 0, y1: 0.5, x2: 3, y2: 0.5 }] } };
    t.entry({ t: "special", src: "dmc:310", n: 2, special: "own:bar" });
    t.ed.setTool("pencil");
    t.ed.commands.run("draw.turnSpecial", 1);
    expect(t.ed.state.specialTurn).toBe(1);
    t.ed.tools.down(at(5, 5));
    t.ed.tools.up(at(5, 5));
    expect(t.ed.doc.layers.specials[0]).toMatchObject({ x: 5, y: 4, w: 1, h: 3, m: [0, -1, 1, 0] });
    expect(chartLines(t.ed.doc)).toEqual([{ x1: 5.5, y1: 4, x2: 5.5, y2: 7, k: t.ed.doc.layers.specials[0]!.k }]);
    t.ed.commands.run("draw.turnSpecial", -1);
    expect(t.ed.state.specialTurn).toBe(0);
  });

  it("a piece cut out carries its special stitches; one drawn by the user goes along to another pattern", () => {
    const { ed } = setup();
    ed.doc.specialDefs = { "own:tick": { id: "own:tick", name: "Tick", w: 1, h: 1, lines: [{ x1: 0, y1: 0.5, x2: 0.5, y2: 1 }, { x1: 0.5, y1: 1, x2: 1, y2: 0 }] } };
    const own = ed.doc.key.findIndex((e) => e?.special === "smyrna2");
    ed.doc.key[own] = { ...ed.doc.key[own]!, special: "own:tick" };
    ed.changed({ keys: true });
    ed.tools.down(at(2, 2));
    ed.tools.up(at(2, 2));
    const piece = extractFragment(ed.doc, new Uint8Array(ed.doc.w * ed.doc.h).fill(1))!;
    const other = createPattern(6, 6);
    insertFragment(other, piece, { x: 0, y: 0 }, false, ALL_SYMBOLS);
    expect(other.specialDefs?.["own:tick"]?.lines).toHaveLength(2);
    expect(other.layers.specials).toHaveLength(1);
    expect(other.key[other.layers.specials[0]!.k]?.special).toBe("own:tick");
  });
});

describe("a held tool over a special stitch (SPEC §6.2)", () => {
  it("Alt: the preview goes at once and comes back on release, the pointer standing still", () => {
    const { ed } = setup();
    ed.tools.move(at(4, 4));
    expect(ed.state.overlay.linePreview).not.toBeNull();
    ed.setMomentaryTool("picker");
    expect(ed.state.overlay.linePreview).toBeNull();
    expect(ed.state.overlay.hover).toEqual({ x: 4, y: 4, size: 1 });
    ed.releaseMomentaryTool("picker");
    expect(ed.state.overlay.linePreview).not.toBeNull();
  });

  it("Space takes the preview away too; off the chart nothing comes back", () => {
    const { ed } = setup();
    ed.tools.move(at(4, 4));
    ed.setMomentaryTool("pan");
    expect(ed.state.overlay.linePreview).toBeNull();
    ed.tools.leave();
    ed.releaseMomentaryTool("pan");
    expect(ed.state.overlay.linePreview).toBeNull();
  });

  it("a backstitch line begun keeps its start", () => {
    const { ed, entry } = setup();
    ed.setActiveEntry(entry({ t: "back", src: "dmc:310", n: 1 }));
    ed.tools.down(point(1, 1));
    ed.tools.up(point(1, 1));
    ed.tools.move(point(3, 1));
    ed.setMomentaryTool("picker");
    expect(ed.state.overlay.chain).toMatchObject({ last: { x: 1, y: 1 }, hover: null });
    expect(ed.state.overlay.hoverPoint).toBeNull();
    ed.releaseMomentaryTool("picker");
    expect(ed.state.overlay.chain?.hover).toEqual({ x: 3, y: 1 });
  });

  it("the picker lights up all lines of the one a press would pick, without a cell square", () => {
    const { ed, k, placed } = setup();
    ed.tools.down(at(4, 4));
    ed.tools.up(at(4, 4));
    ed.tools.move(at(4, 4));
    ed.setMomentaryTool("picker");
    const mark = ed.state.overlay.pickerHighlight;
    expect(mark).toMatchObject({ kind: "special", special: placed()[0], key: k });
    expect(mark?.kind === "special" && mark.lines).toHaveLength(4);
    expect(ed.state.overlay.hover).toBeNull();
    ed.tools.move(at(8, 8));
    expect(ed.state.overlay.pickerHighlight).toBeNull();
  });
});
