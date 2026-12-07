import type { ColorEntry } from "../color/colorEntry";
import { entryKind, type EntryKind } from "../entryKinds/registry";
import { LAYERS } from "../layers/registry";
import type { UsageUnit } from "../layers/types";
import { resolveColor } from "../pattern/resolve";
import type { KeyEntry, KeyIndex, Pattern } from "../pattern/types";
import { calcSettings, type CalcSettings } from "./fabric";
import { islandSums } from "./islands";
import { skeinsFor, STRANDS_PER_SKEIN } from "./skeins";
import { crossPath, HALF, knotPath, linePath, PARTIAL_PATHS, strandMm, withBead, type StitchPath } from "./stitchPaths";
import type { BeadLine, ShoppingList, ThreadLine } from "./types";

/*
 * The shopping list (SPEC §15.67): for each key entry, one strand's floss — stitch by stitch (stitchPaths), the starts
 * and ends of every length (tails %, and at least START_END_MM for each island: islands) — then, per thread, times its
 * strands (a blend's parts each with their own), plus the ease, in metres and skeins. Beads: the count plus the ease,
 * and packs where the brand sells them by count. Facts about the chart come from the layers (`usage`).
 */

/** Floss lost at the start and end of one length, per strand, mm: the least an island costs on top of its stitches. */
export const START_END_MM = 80;

interface EntryTally {
  e: KeyEntry;
  kind: EntryKind;
  /** Stitches on or in cells (one island sweep): where, and one strand's mm each. */
  cells: number[];
  mm: number[];
  /** Lines (backstitch, special stitches), one strand's mm: no islands, the tails % only. */
  lines: number;
  stitches: number;
  beads: number;
}

/** What each key entry takes: one strand's floss (tails in), its stitches and beads. */
export function entryNeeds(p: Pattern, s: CalcSettings = calcSettings(p)): Map<KeyIndex, { strandMm: number; stitches: number; beads: number }> {
  const tallies = new Map<KeyIndex, EntryTally>();
  const pathMm = (path: StitchPath) => strandMm(path, s);
  const sink = (k: KeyIndex, unit: UsageUnit, amount: number, at?: number) => {
    let t = tallies.get(k);
    if (!t) {
      const e = p.key[k];
      if (!e) return;
      tallies.set(k, (t = { e, kind: entryKind(e.t), cells: [], mm: [], lines: 0, stitches: 0, beads: 0 }));
    }
    const place = (path: StitchPath) => {
      t.cells.push(at ?? 0);
      t.mm.push(pathMm(path));
    };
    const { kind, e } = t;
    switch (unit) {
      case "cell":
      case "knot":
        t.stitches++;
        if (kind.beads !== "none") t.beads++;
        if (kind.beads === "only") return;
        // a bead between cells is tacked on with a half cross; a knot is a knot; the rest by their stitch
        if (kind.beads === "withFloss") place(withBead(unit === "knot" ? HALF : crossPath(e.st)));
        else place(unit === "knot" ? knotPath(e.wraps) : crossPath(e.st));
        return;
      case "quarter":
      case "threeQuarter":
      case "petite":
        t.stitches++;
        return place(PARTIAL_PATHS[unit]);
      case "segmentLength":
        t.lines += pathMm(linePath(amount));
        return;
      case "segment":
      case "special":
        t.stitches++;
    }
  };
  for (const l of LAYERS) l.usage(l.get(p.layers), sink, p);

  const keep = 1 - s.tails / 100, scratch = new Int32Array(p.w * p.h), out = new Map<KeyIndex, { strandMm: number; stitches: number; beads: number }>();
  for (const [k, t] of tallies) {
    let strand = t.lines / keep;
    for (const sum of islandSums(t.cells, t.mm, p.w, scratch)) strand += Math.max(sum / keep, sum + START_END_MM);
    out.set(k, { strandMm: strand, stitches: t.stitches, beads: t.beads });
  }
  return out;
}

/** Floss off the skein, metres, for one whole cross in `strands` strands (tails and ease in): a bead stitched as a cross. */
export function crossMetres(s: CalcSettings, strands = 2): number {
  return (strandMm(crossPath(undefined), s) * strands * (1 + s.ease / 100)) / (1 - s.tails / 100) / 1000 / STRANDS_PER_SKEIN;
}

/** What to buy for the chart, with the pattern's own settings (base, thickness, ease, tails). */
export function shoppingList(p: Pattern): ShoppingList {
  const s = calcSettings(p), ease = 1 + s.ease / 100;
  const threads = new Map<string, { item: ColorEntry; mm: number; stitches: number }>();
  const beads = new Map<string, { item: ColorEntry; n: number }>();
  const thread = (item: ColorEntry | undefined, mm: number, stitches: number) => {
    if (!item || !mm) return;
    const t = threads.get(item.id) ?? { item, mm: 0, stitches: 0 };
    t.mm += mm;
    t.stitches += stitches;
    threads.set(item.id, t);
  };
  const bead = (item: ColorEntry | undefined, n: number) => {
    if (!item || !n) return;
    const b = beads.get(item.id) ?? { item, n: 0 };
    b.n += n;
    beads.set(item.id, b);
  };

  for (const [k, need] of entryNeeds(p, s)) {
    const e = p.key[k]!, c = resolveColor(p, e.src);
    if (!c) continue;
    const kind = entryKind(e.t), n = e.n ?? 1;
    if (kind.beads === "only") bead(c, need.beads);
    else if (kind.beads === "withFloss") {
      thread(c.thread, need.strandMm * n, need.stitches);
      bead(c.bead, need.beads);
    } else if (c.isBlend) c.parts?.forEach((q) => thread(q.entry, need.strandMm * q.n, need.stitches));
    else thread(c, need.strandMm * n, need.stitches);
  }

  const byOrder = (a: { item: ColorEntry }, b: { item: ColorEntry }) => a.item.order - b.item.order;
  return {
    threads: [...threads.values()].sort(byOrder).map((t): ThreadLine => {
      const metres = (t.mm * ease) / 1000 / STRANDS_PER_SKEIN;
      return { item: t.item, stitches: t.stitches, metres, skeins: skeinsFor(metres, t.item) };
    }),
    beads: [...beads.values()].sort(byOrder).map((b): BeadLine => {
      const n = Math.ceil(b.n * ease - 1e-9);
      return { item: b.item, beads: n, ...(b.item.pack ? { packs: Math.ceil(n / b.item.pack) } : {}) };
    }),
    settings: s,
  };
}
