import type { ColorEntry } from "../color/colorEntry";
import { entryKind, type EntryKind } from "../entryKinds/registry";
import { LAYERS } from "../layers/registry";
import type { UsageUnit } from "../layers/types";
import { resolveColor } from "../pattern/resolve";
import type { KeyEntry, KeyIndex, Pattern } from "../pattern/types";
import { calcSettings, type CalcSettings } from "./fabric";
import { islandSumsOf } from "./islands";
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
  /** Stitches on or in cells (one island sweep): where, and one strand's path through each. */
  cells: number[];
  pathCells: number[];
  holes: number[];
  mm: number[];
  /** Lines (backstitch, special stitches), one strand's path summed: no islands, the tails % only. */
  lines: [cells: number, holes: number, mm: number];
  stitches: number;
  beads: number;
}

/**
 * What one key entry uses, whatever the fabric (B68 §19 W2): one strand's path through its stitches — per island, its
 * length in cells, its holes and any extra mm (a stitch's floss is cells × the cell's size + holes × the base's
 * thickness + mm, so a sum stays a sum) — the lines', its stitches and beads. The needs on any fabric come from this
 * alone, so a pattern's header can carry it instead of the whole document.
 */
export interface EntryUse {
  k: KeyIndex;
  e: Pick<KeyEntry, "t" | "src" | "n">;
  /** The islands: [cells, holes, mm, how many alike] (a header's — grouped). */
  islands: [number, number, number, number][];
  /** Worked out for one list (not grouped): the islands' sums as columns, quicker than a tuple each. */
  columns?: [cells: number[], holes: number[], mm: number[]];
  lines: [number, number, number];
  stitches: number;
  beads: number;
}

/**
 * What each key entry uses: one strand's paths by island, the lines', the stitches and beads (fabric-free). `group`:
 * islands alike counted together (a header keeps them small); else one each (quicker, for one list).
 */
export function entryUses(p: Pattern, group = true): EntryUse[] {
  const tallies = new Map<KeyIndex, EntryTally>();
  const sink = (k: KeyIndex, unit: UsageUnit, amount: number, at?: number) => {
    let t = tallies.get(k);
    if (!t) {
      const e = p.key[k];
      if (!e) return;
      tallies.set(k, (t = { e, kind: entryKind(e.t), cells: [], pathCells: [], holes: [], mm: [], lines: [0, 0, 0], stitches: 0, beads: 0 }));
    }
    const place = (path: StitchPath) => {
      t.cells.push(at ?? 0);
      t.pathCells.push(path.cells);
      t.holes.push(path.holes);
      t.mm.push(path.mm ?? 0);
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
      case "segmentLength": {
        const l = linePath(amount);
        t.lines = [t.lines[0] + l.cells, t.lines[1] + l.holes, t.lines[2] + (l.mm ?? 0)];
        return;
      }
      case "segment":
      case "special":
        t.stitches++;
    }
  };
  for (const l of LAYERS) l.usage(l.get(p.layers), sink, p);

  const scratch = new Int32Array(p.w * p.h), out: EntryUse[] = [];
  for (const [k, t] of tallies) {
    // one sweep, three sums per island: its length in cells, its holes and extra mm
    const [a, b, c] = islandSumsOf(t.cells, [t.pathCells, t.holes, t.mm], p.w, scratch) as [number[], number[], number[]];
    let islands: [number, number, number, number][] = [];
    if (group) {
      const groups = new Map<string, [number, number, number, number]>();
      a.forEach((cells, i) => {
        const key = `${cells},${b[i]},${c[i]}`, g = groups.get(key);
        if (g) g[3]++;
        else groups.set(key, [cells, b[i]!, c[i]!, 1]);
      });
      islands = [...groups.values()];
    }
    out.push({ k, e: { t: t.e.t, src: t.e.src, ...(t.e.n !== undefined ? { n: t.e.n } : {}) }, islands, ...(group ? {} : { columns: [a, b, c] as [number[], number[], number[]] }), lines: t.lines, stitches: t.stitches, beads: t.beads });
  }
  return out;
}

/** One strand's floss for an entry's uses on a fabric (tails in): each island at least its start and end. */
export function strandOf(u: Pick<EntryUse, "islands" | "lines" | "columns">, s: Pick<CalcSettings, "cell" | "thickness" | "tails">): number {
  const keep = 1 - s.tails / 100, cell = s.cell, th = s.thickness;
  let strand = (u.lines[0] * cell + u.lines[1] * th + u.lines[2]) / keep;
  for (const [cells, holes, extra, n] of u.islands) {
    const sum = cells * cell + holes * th + extra;
    strand += n * Math.max(sum / keep, sum + START_END_MM);
  }
  if (u.columns) {
    const [a, b, c] = u.columns;
    for (let i = 0; i < a.length; i++) {
      const sum = a[i]! * cell + b[i]! * th + c[i]!;
      strand += Math.max(sum / keep, sum + START_END_MM);
    }
  }
  return strand;
}

/** What each key entry takes: one strand's floss (tails in), its stitches and beads. */
export function entryNeeds(p: Pattern, s: CalcSettings = calcSettings(p)): Map<KeyIndex, { strandMm: number; stitches: number; beads: number }> {
  return new Map(entryUses(p, false).map((u) => [u.k, { strandMm: strandOf(u, s), stitches: u.stitches, beads: u.beads }]));
}

/** Floss off the skein, metres, for one whole cross in `strands` strands (tails and ease in): a bead stitched as a cross. */
export function crossMetres(s: CalcSettings, strands = 2): number {
  return (strandMm(crossPath(undefined), s) * strands * (1 + s.ease / 100)) / (1 - s.tails / 100) / 1000 / STRANDS_PER_SKEIN;
}

/** What to buy for the chart, with the pattern's own settings (base, thickness, ease, tails). */
export function shoppingList(p: Pattern): ShoppingList {
  return shoppingFromUses(entryUses(p, false), p, calcSettings(p));
}

/** The colours a pattern's key names: its own, blends and floss + bead (the catalogue's need nothing). */
export type ColourSource = Pick<Pattern, "customs" | "blends" | "combos">;

/**
 * What to buy for key entries' uses, their colours resolved from `colours`, on a fabric (`s`) — the pattern's own, or
 * a project's (B68 §19 W2: a pattern's header carries the uses, so no document is read).
 */
export function shoppingFromUses(uses: readonly EntryUse[], colours: ColourSource, s: CalcSettings): ShoppingList {
  const ease = 1 + s.ease / 100, p = colours as Pattern;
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

  for (const u of uses) {
    const e = u.e, c = resolveColor(p, e.src), strandMm = strandOf(u, s);
    if (!c) continue;
    const kind = entryKind(e.t), n = e.n ?? 1;
    if (kind.beads === "only") bead(c, u.beads);
    else if (kind.beads === "withFloss") {
      thread(c.thread, strandMm * n, u.stitches);
      bead(c.bead, u.beads);
    } else if (c.isBlend) c.parts?.forEach((q) => thread(q.entry, strandMm * q.n, u.stitches));
    else thread(c, strandMm * n, u.stitches);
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
