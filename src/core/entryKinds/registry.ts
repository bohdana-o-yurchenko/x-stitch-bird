import type { EntryKindId, KeyEntry, LayerId } from "../pattern/types";

export type Placement = "cell" | "segment" | "point" | "block";

export type EntryField = "colour" | "blend" | "bead" | "stitchType" | "strands" | "wraps" | "special";

/** How a key-entry kind is placed and edited (ARCHITECTURE §7.2). */
export interface EntryKind {
  id: EntryKindId;
  layer: LayerId;
  /** cell: brush tools · segment: backstitch lines · point: knots on the half grid · block: a special stitch of fixed size. */
  placement: Placement;
  fields: readonly EntryField[];
  defaultStrands: number | null;
  /** Kinds in the same group can be swapped while an entry is on the chart. */
  group: LayerId;
  /**
   * What tells its entries apart on the chart: a chart symbol each, or a line style in a line colour (backstitch,
   * SPEC §2.5) — with its own line colour on the Symbols view and the printed chart.
   */
  marks: "symbol" | "lineStyle";
  /** Its stitches can lean (half crosses): a mirrored copy uses a twin entry with the other diagonal (SPEC §15.3). */
  leans: boolean;
  /** Beads: none, beads alone, or floss + bead. */
  beads: "none" | "only" | "withFloss";
  /**
   * How its floss is counted (shopping list, labels): by the cells it covers (and their stitch), by the length of its
   * lines (backstitch, special stitches), per point it's sewn at (a knot's allowance) — or none (beads alone).
   */
  floss: "cells" | "lines" | "points" | "none";
}

/** In the order the key form offers them: cross, backstitch, special stitch, knot, floss + bead, bead. */
export const ENTRY_KINDS: readonly EntryKind[] = [
  { id: "thread", layer: "stitches", placement: "cell", fields: ["colour", "blend", "stitchType", "strands"], defaultStrands: 2, group: "stitches", marks: "symbol", leans: true, beads: "none", floss: "cells" },
  { id: "back", layer: "segments", placement: "segment", fields: ["colour", "blend", "strands"], defaultStrands: 1, group: "segments", marks: "lineStyle", leans: false, beads: "none", floss: "lines" },
  { id: "special", layer: "specials", placement: "block", fields: ["colour", "blend", "strands", "special"], defaultStrands: 2, group: "specials", marks: "lineStyle", leans: false, beads: "none", floss: "lines" },
  { id: "knot", layer: "knots", placement: "point", fields: ["colour", "blend", "strands", "wraps"], defaultStrands: 2, group: "knots", marks: "symbol", leans: false, beads: "none", floss: "points" },
  { id: "combo", layer: "stitches", placement: "cell", fields: ["colour", "bead", "stitchType", "strands"], defaultStrands: 2, group: "stitches", marks: "symbol", leans: true, beads: "withFloss", floss: "cells" },
  { id: "bead", layer: "beads", placement: "cell", fields: ["bead"], defaultStrands: null, group: "beads", marks: "symbol", leans: false, beads: "only", floss: "none" },
];

const BY_ID = new Map(ENTRY_KINDS.map((k) => [k.id, k]));
export const entryKind = (id: EntryKindId): EntryKind => BY_ID.get(id) ?? ENTRY_KINDS[0]!;

/** Entries of kind `t` are told apart by line styles (backstitch), not chart symbols. */
export const usesLineStyles = (t: EntryKindId): boolean => entryKind(t).marks === "lineStyle";

/** Entries of kind `t` have beads (alone or with floss). */
export const hasBeads = (t: EntryKindId): boolean => entryKind(t).beads !== "none";

/** A bead (or floss + bead) sewn on a grid point, between cells, placed like a French knot. */
export const isPointBead = (e: Pick<KeyEntry, "t" | "st">): boolean => hasBeads(e.t) && e.st === "point";

type EntryLike = Pick<KeyEntry, "t" | "st">;

/**
 * Entries placed unlike the rest of their kind, first match wins (archive/ARCHITECTURE-REVIEW §2). A new way of placing an
 * existing kind is one more rule here, its layer and its tool (editor/tools/registry PLACEMENT_TOOLS).
 */
export const PLACEMENT_RULES: readonly { when: (e: EntryLike) => boolean; placement: Placement; layer: LayerId }[] = [
  { when: isPointBead, placement: "point", layer: "knots" },
];

const ruleFor = (e: EntryLike) => PLACEMENT_RULES.find((r) => r.when(e));

/** Where an entry goes: its kind's placement, unless a placement rule says otherwise. */
export const entryPlacement = (e: EntryLike): Placement => ruleFor(e)?.placement ?? entryKind(e.t).placement;

/** The layer an entry's stitches live in: its kind's, unless a placement rule says otherwise. */
export const entryLayerOf = (e: EntryLike): LayerId => ruleFor(e)?.layer ?? entryKind(e.t).layer;
