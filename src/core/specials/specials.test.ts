import { describe, expect, it } from "vitest";
import { computeUsage, chartTotals, entryCount } from "../calculator/usage";
import { serializePattern } from "../formats/json/serialize";
import { parsePattern } from "../formats/json/parse";
import { exportOxs } from "../formats/oxs/exportOxs";
import { segmentsLayer } from "../layers/points";
import { chartLines } from "../layers/registry";
import { specialsLayer } from "../layers/specials";
import { createPattern } from "../pattern/createPattern";
import { entryLayer, addEntry } from "../pattern/keyEntries";
import { groupsIn } from "../pattern/groups";
import type { Segment, SpecialDef, SpecialStitch } from "../pattern/types";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { TRANSFORMS } from "../transform/cellTransform";
import { entryPlacement } from "../entryKinds/registry";
import {
  BUILT_IN_SPECIALS, cleanSpecialDef, hasSpecials, placeSpecialAt, sameShape, specialDef, specialLines, specialOrigin, specialsOn, turnedLines, turnedSize, turnOf,
} from "./specials";

/** Lines as a comparable set: each line's ends in order, then sorted. */
const lineSet = (list: Segment[]) =>
  list.map((l) => (l.x1 < l.x2 || (l.x1 === l.x2 && l.y1 <= l.y2) ? [l.x1, l.y1, l.x2, l.y2, l.k] : [l.x2, l.y2, l.x1, l.y1, l.k]).join()).sort();

/** An L-shaped stitch of one's own: not symmetric, so every turn and flip shows. */
const ell: SpecialDef = { id: "own:ell", name: "L", w: 2, h: 3, lines: [{ x1: 0, y1: 0, x2: 0, y2: 3 }, { x1: 0, y1: 3, x2: 2, y2: 3 }, { x1: 0, y1: 0, x2: 1, y2: 0.5 }] };

function setup() {
  const p = createPattern(9, 7);
  p.specialDefs = { [ell.id]: ell };
  const smyrna = addEntry(p, { t: "special", src: "dmc:310", n: 2, special: "smyrna2" }, ALL_SYMBOLS);
  const own = addEntry(p, { t: "special", src: "dmc:321", n: 1, special: ell.id }, ALL_SYMBOLS);
  return { p, smyrna, own };
}

describe("special stitches: their own kind of entry, blocks of straight stitches placed as one", () => {
  it("built in: Smyrna crosses, upright cross, Rhodes, Rhodes hearts small and regular, Algerian eye — each inside its block, on the half grid", () => {
    expect(BUILT_IN_SPECIALS.map((d) => [d.id, d.w, d.h, d.lines.length])).toEqual([
      ["smyrna1", 1, 1, 4], ["smyrna2", 2, 2, 4], ["uprightCross", 1, 1, 2], ["rhodes", 2, 2, 8], ["rhodesHeartSmall", 3, 3, 8], ["rhodesHeartLarge", 5, 5, 13], ["algerianEye", 2, 2, 8],
    ]);
    for (const d of BUILT_IN_SPECIALS) {
      // a built-in one passes the same checks one's own does
      expect(cleanSpecialDef({ ...d, id: `own:${d.id}` })?.lines).toEqual(d.lines);
    }
    const lines = specialLines(placeSpecialAt(specialDef({}, "smyrna1")!, 3, 2, 5), specialDef({}, "smyrna1")!);
    expect(lineSet(lines)).toEqual(lineSet([
      { x1: 3, y1: 3, x2: 4, y2: 2, k: 5 }, { x1: 3, y1: 2, x2: 4, y2: 3, k: 5 }, { x1: 3.5, y1: 2, x2: 3.5, y2: 3, k: 5 }, { x1: 3, y1: 2.5, x2: 4, y2: 2.5, k: 5 },
    ]));
  });

  it("the Rhodes stitch crosses the middle; the Rhodes hearts are the needlepoint charts' read over 2 (a hole half a cell): mirror images left to right, the upright one last, top to bottom", () => {
    const rhodes = specialDef({}, "rhodes")!;
    for (const l of rhodes.lines) expect([(l.x1 + l.x2) / 2, (l.y1 + l.y2) / 2]).toEqual([1, 1]);
    for (const id of ["rhodesHeartSmall", "rhodesHeartLarge"]) {
      const d = specialDef({}, id)!, mirror = { ...d, lines: d.lines.map((l) => ({ x1: d.w - l.x1, y1: l.y1, x2: d.w - l.x2, y2: l.y2 })) };
      expect(sameShape(d, mirror), id).toBe(true);
    }
    // the upright one down the middle is the last; the small one's from top to bottom
    for (const id of ["rhodesHeartSmall", "rhodesHeartLarge"]) {
      const d = specialDef({}, id)!, last = d.lines[d.lines.length - 1]!;
      expect([last.x1, last.x2]).toEqual([d.w / 2, d.w / 2]);
    }
    const small = specialDef({}, "rhodesHeartSmall")!.lines.at(-1)!;
    expect(small.y1).toBeLessThan(small.y2);
  });

  it("a special stitch entry is placed as a block, on its own layer; backstitch stays lines", () => {
    const { p, smyrna } = setup();
    expect(entryPlacement(p.key[smyrna]!)).toBe("block");
    expect(entryLayer(p.key[smyrna]!)).toBe("specials");
    expect(entryPlacement({ t: "back" })).toBe("segment");
    expect(p.key[smyrna]).toMatchObject({ t: "special", special: "smyrna2", n: 2 });
  });

  it("the block's middle goes under the pointer; a quarter turn swaps its sides and keeps the sewing order", () => {
    expect(specialOrigin({ w: 2, h: 2 }, { x: 5, y: 5 })).toEqual({ x: 5, y: 5 });
    expect(specialOrigin({ w: 3, h: 3 }, { x: 5, y: 5 })).toEqual({ x: 4, y: 4 });
    expect(turnedSize(ell, turnOf(1))).toEqual({ w: 3, h: 2 });
    // turned clockwise: the long upright stitch lies along the top, from right to left
    expect(turnedLines(ell, turnOf(1))[0]).toEqual({ x1: 3, y1: 0, x2: 0, y2: 0 });
    expect(turnedLines(ell, turnOf(4))).toEqual(ell.lines);
    const placed = placeSpecialAt(ell, 1, 1, 7, turnOf(1));
    expect(placed).toMatchObject({ x: 1, y: 1, w: 3, h: 2, m: [0, -1, 1, 0] });
  });

  it.each(["flipH", "flipV", "rot90cw", "rot180", "rot90ccw"] as const)("%s of the chart moves a special stitch's lines exactly as it moves plain lines", (id) => {
    const { p, own, smyrna } = setup();
    const v: SpecialStitch[] = [placeSpecialAt(ell, 1, 2, own), placeSpecialAt(specialDef(p, "smyrna2")!, 5, 1, smyrna)];
    const size = { w: p.w, h: p.h }, t = TRANSFORMS[id];
    const turned = specialsLayer.transform(v, t, size, { repoint: (k) => k });
    expect(lineSet(specialsLayer.lines!(turned, p))).toEqual(lineSet(segmentsLayer.transform(specialsLayer.lines!(v, p), t, size, { repoint: (k) => k })));
  });

  it("counted one per stitch; their thread is their lines' length; in the totals as special stitches; a group of their own", () => {
    const { p, smyrna } = setup();
    p.layers.specials.push(placeSpecialAt(specialDef(p, "smyrna2")!, 0, 0, smyrna), placeSpecialAt(specialDef(p, "smyrna2")!, 3, 3, smyrna));
    const usage = computeUsage(p), u = usage.perEntry.get(smyrna)!;
    expect(entryCount(u)).toBe(2);
    expect(u.segmentLength).toBeCloseTo(2 * (2 * Math.SQRT2 * 2 + 2 + 2));
    expect(chartTotals(p, usage).specials).toBe(2);
    expect(groupsIn(p)).toEqual(["specials"]);
  });

  it("drawn and exported as lines: in the chart's lines and the .oxs backstitch, named in its palette", () => {
    const { p, smyrna } = setup();
    p.layers.specials.push(placeSpecialAt(specialDef(p, "smyrna2")!, 0, 0, smyrna));
    expect(chartLines(p)).toHaveLength(4);
    const oxs = exportOxs(p);
    expect(oxs.match(/<backstitch /g)).toHaveLength(4);
    expect(oxs).toContain("(Smyrna cross over 4 cells)");
  });

  it("travel in the pattern file with one's own ones and the list turned on, and come back the same", () => {
    const { p, own, smyrna } = setup();
    p.specialsOn = ["smyrna2", ell.id];
    p.layers.specials.push(placeSpecialAt(ell, 1, 1, own), { ...placeSpecialAt(specialDef(p, "smyrna1")!, 6, 6, smyrna), m: [0, -1, 1, 0] });
    const file = JSON.parse(JSON.stringify(serializePattern(p)));
    expect(file.specialDefs).toHaveLength(1);
    expect(file.specialStitches).toHaveLength(2);
    const back = parsePattern(file, ALL_SYMBOLS).pattern;
    expect(back.specialDefs).toEqual(p.specialDefs);
    expect(back.specialsOn).toEqual(["smyrna2", ell.id]);
    expect(back.key[own]).toMatchObject({ t: "special", special: ell.id });
    expect(specialsLayer.equals(back.layers.specials, p.layers.specials)).toBe(true);
  });

  it("an older file (no special stitches at all) opens as before, with special stitches off", () => {
    const p = createPattern(5, 5);
    const file = serializePattern(p);
    expect(file.specialStitches).toBeUndefined();
    expect(file.specialDefs).toBeUndefined();
    const back = parsePattern(file, ALL_SYMBOLS).pattern;
    expect(back.layers.specials).toEqual([]);
    expect(hasSpecials(back)).toBe(false);
  });

  it("a file from a 2.4.0 development build — backstitch placed as a stamp — opens with special stitch entries", () => {
    const file = {
      ...serializePattern(createPattern(6, 6)),
      pal: [{ t: "back", src: "dmc:310", n: 2, sym: "line:solid", stamp: "smyrna2" }, { t: "back", src: "dmc:321", n: 1, sym: "line:dashed", stamp: "own:tick" }, { t: "back", src: "dmc:666", n: 1, sym: "line:dotted" }],
      stamps: [[0, 0, 2, 2, 1, "smyrna2"], [3, 3, 1, 1, 2, "own:tick", 0, -1, 1, 0]],
      stampDefs: [{ id: "own:tick", name: "Tick", w: 1, h: 1, lines: [{ x1: 0, y1: 0.5, x2: 0.5, y2: 1 }, { x1: 0.5, y1: 1, x2: 1, y2: 0 }] }],
    };
    const p = parsePattern(file, ALL_SYMBOLS).pattern;
    expect(p.key.slice(1).map((e) => [e!.t, e!.special])).toEqual([["special", "smyrna2"], ["special", "own:tick"], ["back", undefined]]);
    expect(p.layers.specials.map((s) => [s.def, s.k])).toEqual([["smyrna2", 1], ["own:tick", 2]]);
    expect(p.specialDefs?.["own:tick"]?.name).toBe("Tick");
    expect(specialsOn(p).map((d) => d.id)).toEqual(["smyrna2", "own:tick"]);
  });

  it("one's own from a file is made safe: half-grid stitches inside its block, none twice, nothing empty; the order kept", () => {
    expect(cleanSpecialDef({ id: "own:x", name: " Star ", w: 2, h: 2, lines: [{ x1: 0, y1: 2, x2: 2, y2: 0 }, { x1: 0, y1: 0, x2: 2, y2: 2 }, { x1: 2, y1: 2, x2: 0, y2: 0 }, { x1: 0, y1: 0, x2: 3, y2: 0 }, { x1: 0.3, y1: 0, x2: 1, y2: 1 }, { x1: 1, y1: 1, x2: 1, y2: 1 }] }))
      .toEqual({ id: "own:x", name: "Star", w: 2, h: 2, lines: [{ x1: 0, y1: 2, x2: 2, y2: 0 }, { x1: 0, y1: 0, x2: 2, y2: 2 }] });
    expect(cleanSpecialDef({ id: "smyrna1", name: "", w: 1, h: 1, lines: [{ x1: 0, y1: 0, x2: 1, y2: 1 }] })).toBeNull();
    expect(cleanSpecialDef({ id: "own:big", name: "", w: 99, h: 1, lines: [{ x1: 0, y1: 0, x2: 1, y2: 1 }] })).toBeNull();
    expect(cleanSpecialDef({ id: "own:none", name: "", w: 1, h: 1, lines: [] })).toBeNull();
  });

  it("the same drawing is the same shape whatever the order and direction of its stitches", () => {
    const smyrna = specialDef({}, "smyrna2")!;
    const otherOrder = { w: 2, h: 2, lines: [{ x1: 1, y1: 0, x2: 1, y2: 2 }, { x1: 0, y1: 1, x2: 2, y2: 1 }, { x1: 2, y1: 0, x2: 0, y2: 2 }, { x1: 0, y1: 0, x2: 2, y2: 2 }] };
    expect(sameShape(smyrna, otherOrder)).toBe(true);
    expect(sameShape(smyrna, { ...otherOrder, lines: otherOrder.lines.slice(1) })).toBe(false);
  });

  it("one whose drawing is unknown draws nothing and breaks nothing", () => {
    const { p, smyrna } = setup();
    p.layers.specials.push({ x: 0, y: 0, w: 1, h: 1, def: "own:gone", k: smyrna });
    expect(chartLines(p)).toEqual([]);
    expect(entryCount(computeUsage(p).perEntry.get(smyrna))).toBe(1);
  });

  it("on in a pattern: the ones listed, then any other the key uses", () => {
    const { p } = setup();
    expect(specialsOn(p).map((d) => d.id)).toEqual(["smyrna2", ell.id]);
    p.specialsOn = ["rhodes"];
    expect(specialsOn(p).map((d) => d.id)).toEqual(["rhodes", "smyrna2", ell.id]);
  });
});
