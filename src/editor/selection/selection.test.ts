import { describe, expect, it } from "vitest";
import { testEditor } from "../../../tests/support/editorHarness";

/** Puts a cross of the test's red entry in cell (x, y). */
const put = (t: ReturnType<typeof testEditor>, x: number, y: number) => void (t.ed.doc.layers.stitches[y * t.ed.doc.w + x] = t.red);

/* Selection, floating content and the clipboard (SPEC §15.6): the edges — nothing selected, nothing copied, adding on. */
describe("selection", () => {
  it("nothing selected: copy, delete, flip and crop say so or do nothing; paste with nothing copied says so", () => {
    const t = testEditor();
    const sel = t.ed.selection;
    expect(sel.copy()).toBe(false);
    expect(t.lastToast()).toBe("toasts.selectionEmpty");
    sel.clear();
    sel.transform("flipH");
    expect(t.lastToast()).toBe("toasts.selectionEmpty");
    sel.cropToSelection();
    expect(t.lastToast()).toBe("toasts.selectionEmpty");
    sel.paste();
    expect(t.lastToast()).toBe("toasts.clipboardEmpty");
    expect(sel.lift()).toBe(false);
    sel.nudge(1, 0);
    expect(t.ed.state.floating).toBeNull();
    sel.commitFloating();
    sel.cancelFloating();
    expect(sel.floatingContains({ x: 0, y: 0 })).toBe(false);
  });

  it("the magic wand on an empty cell selects nothing; rectangles add on with Shift; contains reads the mask", () => {
    const t = testEditor();
    const sel = t.ed.selection;
    sel.selectRect({ x: 0, y: 0, w: 2, h: 2 }, false);
    sel.selectSame({ x: 9, y: 9 }, false, false);
    expect(t.ed.state.selection).toBeNull();
    sel.selectRect({ x: 0, y: 0, w: 2, h: 2 }, false);
    sel.selectRect({ x: 5, y: 5, w: 1, h: 1 }, true);
    expect(sel.contains({ x: 1, y: 1 })).toBe(true);
    expect(sel.contains({ x: 5, y: 5 })).toBe(true);
    expect(sel.contains({ x: 3, y: 3 })).toBe(false);
    expect(sel.contains({ x: -1, y: 0 })).toBe(false);
    expect(t.ed.state.selection!.bounds).toEqual({ x: 0, y: 0, w: 6, h: 6 });
    // the wand adding on, everywhere: every cell of that key
    put(t, 8, 8);
    put(t, 9, 0);
    sel.selectSame({ x: 8, y: 8 }, true, true);
    expect(sel.contains({ x: 9, y: 0 })).toBe(true);
    expect(sel.contains({ x: 5, y: 5 })).toBe(true);
  });

  it("moving: lifted, dragged by where it was grabbed, nudged; Esc puts it back; a click elsewhere places it", () => {
    const t = testEditor();
    const sel = t.ed.selection;
    put(t, 1, 1);
    sel.selectRect({ x: 1, y: 1, w: 1, h: 1 }, false);
    expect(sel.lift()).toBe(true);
    expect(sel.lift()).toBe(true);
    expect(sel.floatingContains({ x: 1, y: 1 })).toBe(true);
    sel.startDrag({ x: 1, y: 1 });
    sel.drag({ x: 4, y: 3 });
    sel.endDrag();
    sel.drag({ x: 9, y: 9 });
    sel.nudge(1, 1);
    expect(t.ed.state.floating!.at).toEqual({ x: 5, y: 4 });
    sel.cancelFloating();
    expect(t.ed.doc.layers.stitches[1 * 10 + 1]).toBeTruthy();
    // again, and placed by selecting nothing
    sel.selectRect({ x: 1, y: 1, w: 1, h: 1 }, false);
    sel.nudge(2, 0);
    sel.none();
    expect(t.ed.state.floating).toBeNull();
    expect(t.ed.doc.layers.stitches[1 * 10 + 3]).toBeTruthy();
    expect(t.ed.doc.layers.stitches[1 * 10 + 1]).toBe(0);
  });

  it("cut, then paste where the pointer is (or the corner); pasting over a floating piece places that first", () => {
    const t = testEditor();
    const sel = t.ed.selection;
    put(t, 2, 2);
    sel.selectRect({ x: 2, y: 2, w: 1, h: 1 }, false);
    sel.cut();
    expect(t.ed.doc.layers.stitches[2 * 10 + 2]).toBe(0);
    t.ed.store.setState({ hoverCell: { x: 6, y: 6 } });
    sel.paste();
    expect(t.lastToast()).toBe("toasts.pasted");
    expect(t.ed.state.floating!.at).toEqual({ x: 6, y: 6 });
    t.ed.store.setState({ hoverCell: null });
    sel.paste();
    expect(t.ed.state.floating!.at).toEqual({ x: 0, y: 0 });
    expect(t.ed.doc.layers.stitches[6 * 10 + 6]).toBeTruthy();
    // what's copied can be the floating piece itself
    expect(sel.copy()).toBe(true);
  });

  it("counts per entry: the whole chart with nothing selected; replacing with an entry placed otherwise does nothing", () => {
    const t = testEditor();
    put(t, 0, 0);
    put(t, 1, 0);
    expect(t.ed.selection.keyCounts().get(t.red)).toBe(2);
    const knot = t.entry({ t: "knot", src: "dmc:310", n: 2 });
    const before = [...t.ed.doc.layers.stitches];
    t.ed.selection.replaceKey(t.red, knot);
    expect([...t.ed.doc.layers.stitches]).toEqual(before);
  });
});
