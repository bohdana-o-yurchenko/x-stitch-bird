import { beforeEach, describe, expect, it } from "vitest";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { createPattern } from "./createPattern";
import { addEntry } from "./keyEntries";
import {
  addFlossPatch, canAddFloss, canSaveDraft, draftColour, draftEntry, draftFor, draftForDuplicate, draftLines, draftSlot, duplicateOf, inkPatch, kindPatch, kindRefusal,
  lineColourPatch, lineStrandsPatch, modePatch, offeredKinds, resolveDraftSource, symbolPatch, withoutLinePatch, type KeyDraft,
} from "./keyEntryDraft";
import type { Pattern } from "./types";

/** What the key form's choices do to its draft (SPEC §8). */
let p: Pattern;
const NEW = { used: false };
const entry = (k: Parameters<typeof addEntry>[1]) => addEntry(p, k, ALL_SYMBOLS);
const draft = (patch: Partial<KeyDraft> = {}, edit?: number): KeyDraft => ({ ...draftFor(p, ALL_SYMBOLS, edit), ...patch });

beforeEach(() => {
  p = createPattern(10, 10);
  p.strands = 3;
});

describe("the draft of an entry", () => {
  it("a new one: a black thread, the pattern's strands, the first free symbol", () => {
    entry({ t: "thread", src: "dmc:321", n: 2, st: "full" });
    expect(draft()).toMatchObject({ t: "thread", mode: "single", thread: "dmc:310", n: 3, st: "full", sym: ALL_SYMBOLS[1], wraps: 2 });
  });

  it("an entry read back, and its duplicate with a symbol of its own", () => {
    p.blends["blend:x"] = { parts: [{ id: "dmc:310", n: 1 }, { id: "dmc:321", n: 2 }] };
    const k = entry({ t: "knot", src: "blend:x", n: null, wraps: 3 });
    const d = draftFor(p, ALL_SYMBOLS, k), copy = draftForDuplicate(p, ALL_SYMBOLS, k);
    expect(d).toMatchObject({ t: "knot", mode: "blend", slots: [{ id: "dmc:310", n: 1 }, { id: "dmc:321", n: 2 }], wraps: 3, sym: p.key[k]!.sym });
    expect(copy).toEqual({ ...d, sym: ALL_SYMBOLS[1] });
    expect(draftForDuplicate(p, ALL_SYMBOLS, 99)).toEqual(draft());
  });
});

describe("changing the kind", () => {
  const to = (d: KeyDraft, t: KeyDraft["t"], of: Parameters<typeof kindPatch>[4] = NEW) => ({ ...d, ...kindPatch(p, ALL_SYMBOLS, d, t, of) });

  it("a new backstitch has one strand and a line style; back to a cross, the pattern's strands and a symbol", () => {
    const back = to(draft(), "back");
    expect(back).toMatchObject({ t: "back", n: 1, sym: "line:solid", ink: "#1D1A16" });
    expect(to(back, "thread")).toMatchObject({ t: "thread", n: 3, sym: ALL_SYMBOLS[0] });
    // strands chosen by hand stay
    expect(to({ ...back, n: 2 }, "knot").n).toBe(2);
    expect(to(draft({ n: 1 }), "knot").n).toBe(1);
    p.strands = 0;
    expect(to(back, "thread").n).toBe(2);
  });

  it("a bead has no strands of its own to set, and the family's symbol stays", () => {
    expect(to(draft({ t: "back", n: 1, sym: "line:solid" }), "bead").n).toBe(1);
    const d = draft({ sym: ALL_SYMBOLS[7] });
    expect(to(d, "bead").sym).toBe(d.sym);
  });

  it("an entry being edited keeps its strands", () => {
    const k = entry({ t: "thread", src: "dmc:310", n: 4, st: "half" });
    expect(to(draft({}, k), "back", { edit: k, used: false })).toMatchObject({ n: 4, st: "half" });
  });

  it("only beads sit on a grid point: any other kind becomes a full stitch, one on the chart stays on its point", () => {
    const d = draft({ t: "combo", st: "point" });
    expect(to(d, "bead").st).toBe("point");
    expect(to(d, "thread").st).toBe("full");
    const knot = entry({ t: "knot", src: "dmc:310", n: 2 });
    expect(to(draft({}, knot), "bead", { edit: knot, used: true }).st).toBe("point");
    expect(to(draft({}, knot), "bead", { edit: knot, used: false }).st).toBe("full");
  });

  it("on the chart, only a kind placed the same way", () => {
    const knot = entry({ t: "knot", src: "dmc:310", n: 2 }), d = draft({}, knot);
    expect(kindRefusal(p, d, "bead", { edit: knot, used: true })).toBeNull();
    expect(kindRefusal(p, d, "thread", { edit: knot, used: true })).toBe("placement");
    expect(kindRefusal(p, d, "thread", { edit: knot, used: false })).toBeNull();
    expect(kindRefusal(p, draft(), "back", NEW)).toBeNull();
  });

  it("a special stitch on the chart becomes only another of its size; none named is the one it was", () => {
    const k = entry({ t: "special", src: "dmc:310", n: 2, special: "smyrna2" }), d = draft({}, k), of = { edit: k, used: true };
    expect(kindRefusal(p, d, "special", of)).toBeNull();
    expect(kindRefusal(p, d, "special", of, "smyrna2")).toBeNull();
    expect(kindRefusal(p, d, "special", of, "smyrna1")).toBe("specialSize");
  });

  it("offers the kinds the pattern uses, always the draft's own, a special stitch only when it is one", () => {
    const ids = (...a: Parameters<typeof offeredKinds>) => offeredKinds(...a).map((k) => k.id);
    expect(ids("thread", { beads: true, knots: true, back: true })).toEqual(["thread", "back", "knot", "combo", "bead"]);
    expect(ids("thread", { beads: false, knots: false, back: false })).toEqual(["thread"]);
    expect(ids("bead", { beads: false, knots: true, back: false })).toEqual(["thread", "knot", "bead"]);
    expect(ids("special", { beads: false, knots: false, back: false })).toEqual(["thread", "special"]);
  });
});

describe("a line's style and colour", () => {
  it("a colour chosen brings the first style free in it, unless the style was picked by hand", () => {
    entry({ t: "back", src: "dmc:310", n: 1, sym: "line:solid", ink: "#E6194B" });
    expect(inkPatch(p, ALL_SYMBOLS, "#E6194B", true)).toEqual({ ink: "#E6194B", sym: "line:dashed" });
    expect(inkPatch(p, ALL_SYMBOLS, "#E6194B", false)).toEqual({ ink: "#E6194B" });
  });

  it("a style chosen comes in its first free colour, unless the colour was picked by hand; a symbol has none", () => {
    entry({ t: "back", src: "dmc:310", n: 1, sym: "line:solid" });
    const line = draft({ t: "back" });
    expect(symbolPatch(p, line, "line:solid", true)).toEqual({ sym: "line:solid", ink: "#E6194B" });
    expect(symbolPatch(p, line, "line:solid", false)).toEqual({ sym: "line:solid" });
    expect(symbolPatch(p, draft(), ALL_SYMBOLS[3]!, true)).toEqual({ sym: ALL_SYMBOLS[3] });
  });
});

describe("the colour lines", () => {
  const blend = (...ids: (string | null)[]) => draft({ mode: "blend", slots: ids.map((id) => ({ id, n: 1 })) });

  it("one for a floss (up to 6 strands) or a bead, two for floss + bead", () => {
    const floss = { kind: "thread", id: "dmc:310", strands: { n: 3, max: 6 }, removable: false }, bead = { kind: "bead", id: "bead:00557", removable: false };
    expect(draftLines(draft())).toEqual([floss]);
    expect(draftLines(draft({ t: "bead" }))).toEqual([bead]);
    // floss + bead can't be a blend: a blend chosen before doesn't count
    expect(draftLines(draft({ t: "combo", mode: "blend" }))).toEqual([floss, bead]);
  });

  it("a blend: two or three threads of up to 3 strands, one can leave only when there are three", () => {
    const two = blend("dmc:310", "dmc:321");
    expect(draftLines(two).map((l) => [l.slot, l.strands, l.removable])).toEqual([[0, { n: 1, max: 3 }, false], [1, { n: 1, max: 3 }, false]]);
    expect(canAddFloss(two)).toBe(true);
    const three = { ...two, ...addFlossPatch(two) };
    expect(three.slots[2]).toEqual({ id: null, n: 1 });
    expect(canAddFloss(three)).toBe(false);
    expect(draftLines(three).every((l) => l.removable)).toBe(true);
    expect(withoutLinePatch(three, draftLines(three)[0]!)).toEqual({ slots: [{ id: "dmc:321", n: 1 }, { id: null, n: 1 }] });
    expect(canAddFloss(draft())).toBe(false);
  });

  it("a colour and strands go to their own line", () => {
    const combo = draft({ t: "combo" }), [floss, bead] = draftLines(combo);
    expect(lineColourPatch(combo, floss!, "dmc:666")).toEqual({ thread: "dmc:666" });
    expect(lineColourPatch(combo, bead!, "bead:02011")).toEqual({ bead: "bead:02011" });
    expect(lineStrandsPatch(combo, floss!, 5)).toEqual({ n: 5 });
    const two = blend("dmc:310", null), second = draftLines(two)[1]!;
    expect(lineColourPatch(two, second, "dmc:666")).toEqual({ slots: [{ id: "dmc:310", n: 1 }, { id: "dmc:666", n: 1 }] });
    expect(lineStrandsPatch(two, second, 2)).toEqual({ slots: [{ id: "dmc:310", n: 1 }, { id: null, n: 2 }] });
  });

  it("a blend starts with the floss there was", () => {
    const d = draft({ thread: "dmc:666", slots: [{ id: "dmc:310", n: 2 }, { id: "dmc:321", n: 1 }] });
    expect(modePatch(d, "blend")).toEqual({ mode: "blend", slots: [{ id: "dmc:666", n: 2 }, { id: "dmc:321", n: 1 }] });
    expect(modePatch({ ...d, thread: "" }, "blend")).toEqual({ mode: "blend" });
    expect(modePatch({ ...d, mode: "blend" }, "blend")).toEqual({ mode: "blend" });
    expect(modePatch({ ...d, mode: "blend" }, "single")).toEqual({ mode: "single" });
  });
});

describe("the entry a draft makes", () => {
  it("can be saved once everything it needs is chosen", () => {
    const can = (patch: Partial<KeyDraft>) => canSaveDraft(p, draft(patch));
    expect(can({})).toBe(true);
    expect(can({ thread: "" })).toBe(false);
    expect(can({ t: "combo", bead: "" })).toBe(false);
    expect(can({ t: "special", special: "" })).toBe(false);
    expect(can({ t: "special", special: "smyrna1" })).toBe(true);
    expect(can({ mode: "blend", slots: [{ id: "dmc:310", n: 1 }, { id: null, n: 1 }] })).toBe(false);
    expect(can({ mode: "blend", slots: [{ id: "dmc:310", n: 1 }, { id: "dmc:310", n: 2 }] })).toBe(false);
  });

  it("has only its kind's fields", () => {
    const d = draft({ st: "half", ink: "#E6194B", special: "smyrna1" }), none = { st: undefined, wraps: undefined, ink: undefined, special: undefined };
    expect(draftEntry(d, "x")).toEqual({ ...none, t: "thread", src: "x", n: 3, st: "half" });
    expect(draftEntry({ ...d, mode: "blend" }, "x").n).toBeNull();
    expect(draftEntry({ ...d, t: "back" }, "x")).toEqual({ ...none, t: "back", src: "x", n: 3, ink: "#E6194B" });
    expect(draftEntry({ ...d, t: "special" }, "x")).toEqual({ ...none, t: "special", src: "x", n: 3, ink: "#E6194B", special: "smyrna1" });
    expect(draftEntry({ ...d, t: "knot" }, "x")).toEqual({ ...none, t: "knot", src: "x", n: 3, wraps: 2 });
    expect(draftEntry({ ...d, t: "bead" }, "x")).toEqual({ ...none, t: "bead", src: "x", n: undefined });
    expect(draftEntry({ ...d, t: "bead", st: "point" }, "x").st).toBe("point");
  });

  it("a new blend or floss + bead comes into the pattern only when it's made", () => {
    const d = draft({ t: "combo" });
    expect(resolveDraftSource(p, d, false)).toBe("combo:new");
    expect(p.combos).toEqual({});
    const id = resolveDraftSource(p, d, true)!;
    expect(p.combos[id]).toEqual({ thread: "dmc:310", bead: "bead:00557" });
    expect(resolveDraftSource(p, d, true)).toBe(id);
  });

  it("finds the same entry in the key, never the one being edited", () => {
    const k = entry({ t: "thread", src: "dmc:310", n: 3, st: "full" });
    expect(duplicateOf(p, draft())).toBe(k);
    expect(duplicateOf(p, draft(), k)).toBe(0);
    expect(duplicateOf(p, draft({ thread: "" }))).toBe(0);
  });

  it("the preview: a blend's strands together, a bead's shape, a line's colour, the special stitch chosen", () => {
    const slot = (patch: Partial<KeyDraft>) => {
      const d = draft(patch);
      return draftSlot(p, d, draftColour(p, d)!);
    };
    expect(slot({})).toMatchObject({ t: "thread", n: 3, bead: undefined });
    expect(slot({})).not.toHaveProperty("lineInk");
    expect(slot({ mode: "blend", slots: [{ id: "dmc:310", n: 1 }, { id: "dmc:321", n: 3 }] }).n).toBe(4);
    expect(slot({ t: "bead" })).toMatchObject({ n: 1, bead: { shape: expect.anything() } });
    expect(slot({ t: "combo" })).toMatchObject({ n: 3, bead: { shape: expect.anything() } });
    expect(slot({ t: "back", ink: "#E6194B" }).lineInk).toBe("#E6194B");
    expect(slot({ t: "special", special: "smyrna1" }).special?.id).toBe("smyrna1");
  });
});
