import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { at, testEditor } from "../../../tests/support/editorHarness";
import { commitEntry, draftFor } from "./keyEntries";
import { applySpecials, saveOwnSpecial, setSpecialOn, setSpecialsEnabled, specialChoices } from "./specials";
import { dropFromLibrary, everySpecialId, saveInLibrary, savedLibrary } from "../specialsLibrary";
import { createPattern } from "@/core/pattern/createPattern";

const tick = { name: "Tick", w: 1, h: 1, lines: [{ x1: 0, y1: 0.5, x2: 0.5, y2: 1 }, { x1: 0.5, y1: 1, x2: 1, y2: 0 }] };
const special = (ed: ReturnType<typeof testEditor>["ed"], id: string) => ({ ...draftFor(ed), t: "special" as const, n: 2, sym: "line:solid", special: id });

/** This browser's storage, in memory. */
function storage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
}
beforeEach(async () => {
  vi.stubGlobal("localStorage", storage());
  // the library lives in the open database (the guest's here, B68): each test starts with it empty
  const { whenOpen } = await import("../sync/open");
  await (await whenOpen()).clear();
});
afterEach(() => vi.unstubAllGlobals());

describe("special stitches in the key", () => {
  it("a special stitch entry places special stitches, and turns its stitch on in the pattern", () => {
    const { ed } = testEditor(10, 10);
    const k = commitEntry(ed, special(ed, "smyrna1"))!;
    expect(ed.doc.key[k]).toMatchObject({ t: "special", special: "smyrna1", n: 2 });
    expect(ed.doc.specialsOn).toEqual(["smyrna1"]);
    ed.tools.down(at(3, 3));
    ed.tools.up(at(3, 3));
    expect(ed.doc.layers.specials).toHaveLength(1);
    expect(draftFor(ed, k).special).toBe("smyrna1");
  });

  it("without a special stitch chosen there's nothing to add", () => {
    const { ed } = testEditor();
    expect(commitEntry(ed, special(ed, ""))).toBeNull();
  });

  it("a new entry starts with the first one turned on", () => {
    const { ed } = testEditor();
    ed.doc.specialsOn = ["rhodes", "smyrna2"];
    expect(draftFor(ed).special).toBe("rhodes");
  });

  it("on the chart, it may become another one of the same size — the placed ones follow — but not one of another size, nor another kind", () => {
    const { ed, lastToast } = testEditor(10, 10);
    const k = commitEntry(ed, special(ed, "smyrna2"))!;
    ed.tools.down(at(3, 3));
    ed.tools.up(at(3, 3));
    expect(commitEntry(ed, { ...draftFor(ed, k), special: "smyrna1" }, k)).toBeNull();
    expect(lastToast()).toBe("keyDialog.specialLocked");
    expect(commitEntry(ed, { ...draftFor(ed, k), special: "rhodes" }, k)).toBe(k);
    expect(ed.doc.layers.specials.map((s) => s.def)).toEqual(["rhodes"]);
    expect(commitEntry(ed, { ...draftFor(ed, k), t: "back" }, k)).toBeNull();
    expect(lastToast()).toBe("keyDialog.typeLocked");
    // its colour may change
    expect(commitEntry(ed, { ...draftFor(ed, k), thread: "dmc:321" }, k)).toBe(k);
  });

  it("not yet on the chart, it may become backstitch and back", () => {
    const { ed } = testEditor();
    const k = commitEntry(ed, special(ed, "smyrna2"))!;
    expect(commitEntry(ed, { ...draftFor(ed, k), t: "back" }, k)).toBe(k);
    expect(ed.doc.key[k]!.t).toBe("back");
    expect(ed.doc.key[k]!.special).toBeUndefined();
  });
});

describe("one's own special stitches", () => {
  it("kept in the pattern (turned on) and in this browser's library, once however often it's drawn the same", () => {
    const { ed } = testEditor();
    const a = saveOwnSpecial(ed, tick), b = saveOwnSpecial(ed, { ...tick, name: "" });
    expect(a).toMatch(/^own:/);
    expect(b).toBe(a);
    expect(Object.keys(ed.doc.specialDefs!)).toEqual([a]);
    expect(ed.doc.specialsOn).toEqual([a]);
    expect(savedLibrary().map((d) => [d.id, d.name])).toEqual([[a, "Tick"]]);
  });

  it("changed: the same id, in the pattern and the library; its size stays once the chart has it", () => {
    const { ed, lastToast } = testEditor(10, 10);
    const id = saveOwnSpecial(ed, tick);
    expect(saveOwnSpecial(ed, { ...tick, id, name: "Tick 2", lines: tick.lines.slice(0, 1) })).toBe(id);
    expect(ed.doc.specialDefs![id]!.lines).toHaveLength(1);
    expect(savedLibrary()[0]!.name).toBe("Tick 2");
    commitEntry(ed, special(ed, id));
    ed.tools.down(at(3, 3));
    ed.tools.up(at(3, 3));
    expect(saveOwnSpecial(ed, { ...tick, id, w: 2 })).toBe("");
    expect(lastToast()).toBe("specials.sizeLocked");
  });

  it("a drawing with nothing in it isn't kept", () => {
    const { ed } = testEditor();
    expect(saveOwnSpecial(ed, { ...tick, lines: [] })).toBe("");
    expect(ed.doc.specialDefs ?? {}).toEqual({});
  });

  it("another pattern turns one on from the library: a copy goes into it", () => {
    const first = testEditor();
    const id = saveOwnSpecial(first.ed, tick);
    const { ed } = testEditor();
    expect(specialChoices(ed.doc).own.map((d) => d.id)).toEqual([id]);
    expect(setSpecialOn(ed, id, true)).toBe(true);
    expect(ed.doc.specialDefs?.[id]?.name).toBe("Tick");
  });
});

describe("your own on the Stitches page (no pattern open)", () => {
  it("drawn: kept once however often drawn the same; changed in place; a copy is a new one; deleted", () => {
    const a = saveInLibrary(tick)!, again = saveInLibrary({ ...tick, name: "" })!;
    expect(again.id).toBe(a.id);
    expect(saveInLibrary({ ...tick, id: a.id, name: "Tick 2", lines: tick.lines.slice(0, 1) })!.lines).toHaveLength(1);
    expect(savedLibrary().map((d) => d.name)).toEqual(["Tick 2"]);
    const copy = saveInLibrary({ ...tick, name: "Tick (copy)", lines: [{ x1: 0, y1: 0, x2: 1, y2: 1 }] })!;
    expect(copy.id).not.toBe(a.id);
    expect(saveInLibrary({ ...tick, lines: [] })).toBeNull();
    dropFromLibrary(a.id);
    expect(savedLibrary().map((d) => d.name)).toEqual(["Tick (copy)"]);
  });
});

describe("special stitches on and off in a pattern", () => {
  it("one the key uses can't be turned off, nor all of them", () => {
    const { ed, lastToast } = testEditor();
    commitEntry(ed, special(ed, "smyrna2"));
    expect(setSpecialOn(ed, "smyrna2", false)).toBe(false);
    expect(lastToast()).toBe("specials.usedInKey");
    expect(setSpecialsEnabled(ed, false)).toBe(false);
    expect(setSpecialOn(ed, "rhodes", true)).toBe(true);
    expect(setSpecialOn(ed, "rhodes", false)).toBe(true);
    expect(ed.doc.specialsOn).toEqual(["smyrna2"]);
  });

  it("turned on, a pattern gets all of them — built in and your own — with no choosing (SPEC §15.63)", () => {
    saveInLibrary(tick);
    const { ed } = testEditor();
    expect(setSpecialsEnabled(ed, true)).toBe(true);
    expect(ed.doc.specialsOn).toEqual(everySpecialId());
    expect(ed.doc.specialsOn).toHaveLength(8);
    // your own come into the pattern too
    expect(Object.values(ed.doc.specialDefs ?? {}).map((d) => d.name)).toEqual(["Tick"]);
    const p = createPattern(5, 5);
    applySpecials(p, everySpecialId());
    expect(p.specialsOn).toHaveLength(8);
    expect(setSpecialsEnabled(ed, false)).toBe(true);
    expect(ed.doc.specialsOn).toBeUndefined();
  });

});
