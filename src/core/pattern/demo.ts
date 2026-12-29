import { BUILT_IN_SPECIALS } from "../specials/builtIn";
import { applyMaterials, NEW_MATERIALS } from "./brands";
import { createPattern } from "./createPattern";
import { addEntry } from "./keyEntries";
import { REED_LEAVES, REED_TIPS, STORK, STORK_W, SUN_QUARTERS, SUN_THREE_QUARTERS } from "./stork";
import type { Corner, CustomColor, KeyIndex, PartialKindId, Pattern } from "./types";

/*
 * The start design (SPEC §15.53): what a first visit opens. The landing's stork by a lake, with a heart on a thread in
 * its beak. It has every kind of stitch the app knows: full and half crosses, a blend, ¾, ¼ and petite stitches,
 * backstitch, French knots, beads, floss + bead, and a special stitch.
 */

/**
 * Kreinik Blending Filament 002 Gold: a thread of the start design before this one (the great tit), kept in the
 * designs begun from it and never in an account.
 */
export const DEMO_KREINIK: CustomColor = { id: "custom:demo-kreinik-002", kind: "thread", brand: "Kreinik", code: "002", name: "Gold", hex: "#c9a44c" };

/** The lines’ colours on the Symbols view: two red ones in the key, told apart there. */
const RED_INK = "#E6194B", ORANGE_INK = "#F07800";

/** `name`: the design's name in the person's language. */
export function demoPattern(symbols: readonly string[], name: string): Pattern {
  const p = createPattern(STORK_W, STORK.length, name);
  // every thread and bead brand, as a new pattern (SPEC §15.39)
  applyMaterials(p, NEW_MATERIALS);
  p.specialsOn = BUILT_IN_SPECIALS.map((d) => d.id);
  p.blends["blend:sun"] = { parts: [{ id: "dmc:739", n: 1 }, { id: "dmc:3821", n: 1 }] };
  p.combos["combo:eye"] = { thread: "dmc:310", bead: "bead:02014" };
  const add = (e: Parameters<typeof addEntry>[1]) => addEntry(p, e, symbols);

  const black = add({ t: "thread", src: "dmc:310", n: 2, st: "full", sym: "sym:square" });
  const red = add({ t: "thread", src: "dmc:321", n: 2, st: "full", sym: "sym:heart" });
  const water = add({ t: "thread", src: "dmc:3846", n: 2, st: "full", sym: "sym:circle" });
  const sun = add({ t: "thread", src: "blend:sun", n: null, st: "full", sym: "sym:star" });
  const shallow = add({ t: "thread", src: "dmc:3846", n: 2, st: "half", sym: "sym:triangle" });
  const leaf = add({ t: "back", src: "dmc:310", n: 1, sym: "line:solid" });
  const thread = add({ t: "back", src: "dmc:321", n: 1, sym: "line:solid", ink: ORANGE_INK });
  const reed = add({ t: "knot", src: "dmc:310", n: 2, wraps: 2, sym: "sym:circle-dot" });
  const eye = add({ t: "combo", src: "combo:eye", n: 2, st: "full", sym: "sym:diamond" });
  const drop = add({ t: "bead", src: "bead:02097", sym: "sym:hexagon" });
  const heart = add({ t: "special", src: "dmc:321", n: 2, sym: "line:solid", ink: RED_INK, special: "rhodesHeartLarge" });

  const { stitches, beads, knots, partials, segments, specials } = p.layers;
  const crosses: Record<string, KeyIndex> = { S: sun, K: black, R: red, e: eye, C: water, h: shallow };
  STORK.forEach((row, y) => [...row].forEach((c, x) => {
    if (crosses[c]) stitches[y * p.w + x] = crosses[c];
    else if (c === "b") beads[y * p.w + x] = drop;
    else if (c === "n") knots.push({ x: x + 0.5, y: y + 0.5, k: reed });
  }));
  const part = (kind: PartialKindId, k: KeyIndex) => ([x, y, corner]: readonly [number, number, Corner]) => {
    const at = y * p.w + x;
    partials.set(at, [...(partials.get(at) ?? []), { kind, corner, k }]);
  };
  SUN_THREE_QUARTERS.forEach(part("threeQuarter", sun));
  SUN_QUARTERS.forEach(part("quarter", sun));
  REED_TIPS.forEach(part("petite", black));
  for (const line of REED_LEAVES) line.slice(1).forEach(([x2, y2], i) => segments.push({ x1: line[i]![0], y1: line[i]![1], x2, y2, k: leaf }));
  // the heart hangs on a thread from the tip of the beak
  segments.push({ x1: 103.5, y1: 16, x2: 103.5, y2: 21.5, k: thread });
  specials.push({ x: 101, y: 21, w: 5, h: 5, def: "rhodesHeartLarge", k: heart });
  return p;
}
