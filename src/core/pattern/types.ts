/** Index into `Pattern.key`. 0 always means "nothing". */
export type KeyIndex = number;

/** `point`: beads only (plain or with floss) — sewn on a grid point, like a French knot, not in a cell. */
export type StitchTypeId = "full" | "half" | "halfb" | "point";
/** `special`: a special stitch (Smyrna cross, Rhodes…) — a fixed block of straight stitches placed as one (core/specials). */
export type EntryKindId = "thread" | "combo" | "bead" | "back" | "knot" | "special";
/** What a pattern is stitched on (SPEC §15.67): fabric (Aida, evenweave, linen), a plastic canvas, a wooden blank. */
export type BaseId = "fabric" | "plastic" | "wood";

/** A real fabric named by a pattern (SPEC §15.69). */
export interface FabricRef {
  id: string;
  name: string;
}
export type PartialKindId = "quarter" | "threeQuarter" | "petite";
/** Cell corner: 0 top-left, 1 top-right, 2 bottom-right, 3 bottom-left. */
export type Corner = 0 | 1 | 2 | 3;

export interface KeyEntry {
  t: EntryKindId;
  /** Colour id: `dmc:…`, `bead:…`, `custom:…`, `blend:…` or `combo:…`. */
  src: string;
  /** Strands; `null` for blends (each part carries its own). */
  n?: number | null;
  st?: StitchTypeId;
  sym: string;
  wraps?: number;
  /** Backstitch and special stitches: the line's colour on the Symbols view and the PDF chart to print; absent = black. */
  ink?: string;
  /** Special stitches only: which one (a built-in id like `smyrna2`, or the pattern's own `own:…`; core/specials). */
  special?: string;
}

export interface BlendPart {
  id: string;
  n: number;
}
export interface Blend {
  parts: BlendPart[];
}
export interface Combo {
  thread: string;
  bead: string;
}
export interface CustomColor {
  id: string;
  kind: "thread" | "bead";
  brand: string;
  code: string;
  name: string;
  hex: string;
  series?: string;
}

/** Points are in grid units with half-unit precision (0..w, 0..h). */
export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  k: KeyIndex;
}
export interface Knot {
  x: number;
  y: number;
  k: KeyIndex;
}
export interface PartialStitch {
  kind: PartialKindId;
  corner: Corner;
  k: KeyIndex;
}

/**
 * One stitch of a special stitch, in half-grid units from its block's top-left corner (0..w, 0..h): the needle comes
 * up at (x1, y1) and goes down at (x2, y2). The stitches are sewn in the order of the list.
 */
export interface SpecialLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** A special stitch: a fixed block of `w`×`h` cells and the straight stitches in it, in sewing order, placed as one. */
export interface SpecialDef {
  id: string;
  name: string;
  w: number;
  h: number;
  lines: SpecialLine[];
}

/**
 * A special stitch on the chart: its block (top-left cell, size as placed) and how it's turned — `m` maps the stitch's own
 * directions onto the chart's ([a, b, c, d]: x' = a·x + b·y, y' = c·x + d·y around the block's middle); absent: as drawn.
 */
export interface SpecialStitch {
  x: number;
  y: number;
  w: number;
  h: number;
  def: string;
  k: KeyIndex;
  m?: [number, number, number, number];
}

export interface Layers {
  stitches: Uint16Array;
  beads: Uint16Array;
  partials: Map<number, PartialStitch[]>;
  segments: Segment[];
  knots: Knot[];
  ambiguous: Set<number>;
  specials: SpecialStitch[];
}
export type LayerId = keyof Layers;

export interface PatternMeta {
  designer?: string;
  publisher?: string;
  source?: string;
  sourceYear?: string;
  sourceRef?: string;
  copyright?: string;
  notes?: string;
  instructions?: string;
  mappedBy?: string;
  mappedDate?: string;
}

export interface GridNumbering {
  x0: number;
  y0: number;
  label: 10 | 5;
  fromCentre: boolean;
}

export interface Pattern {
  id: string;
  name: string;
  w: number;
  h: number;
  /** Fabric count; 14.01 / 16.01 encode "28 / 32 ct over 2" (SPEC §3.1). Use `Math.floor` for maths. */
  count: number;
  strands: number;
  fabric: string;
  /** What it is stitched on (SPEC §15.67): absent = fabric. */
  base?: BaseId;
  /**
   * The real fabric it's meant for (SPEC §15.69): the catalogue's or one's own id, and its name as it was then (shown
   * wherever the fabric itself can't be looked up). Set with the count and colour; changing either by hand drops it.
   */
  fabricRef?: FabricRef;
  /** The cloth has no colour of its own: the screen shows it in the look's tone (`isClear`, core/pattern/cloth). Only ever true. */
  clearCloth?: true;
  /** The base's thickness in mm (core/calculator/fabric); absent = the base's own. */
  thickness?: number;
  /** Fabric spare on each side, cm; absent = 5. Fabric only: a plastic or wooden blank is used as it is. */
  margin?: number;
  /** Spare floss and beads on top of what the chart needs, %; absent = 10. */
  ease?: number;
  /** Floss lost at the start and end of every length cut, %; absent = 15. */
  tails?: number;
  meta: PatternMeta;
  grid: GridNumbering;
  key: (KeyEntry | null)[];
  blends: Record<string, Blend>;
  combos: Record<string, Combo>;
  customs: Record<string, CustomColor>;
  /** Thread brands, by name, in the picker's order (SPEC §15.28). Optional: absent means DMC (core/pattern/brands). */
  brands?: string[];
  /** Only its one thread brand: the key form offers no other (SPEC §15.31). */
  onlyBrand?: boolean;
  /** Bead brands, by name (SPEC §15.31). Absent: all built-in ones. */
  beadBrands?: string[];
  /** Only its one bead brand. */
  onlyBeadBrand?: boolean;
  /** No beads in this pattern: the key form offers no bead or floss + bead. */
  noBeads?: boolean;
  /**
   * Special stitches offered in this pattern's key form, by id, in order (built-in and own). Absent: none — the key
   * form has no Special stitch (SPEC §15.58). Ones the key uses count as on whether listed or not.
   */
  specialsOn?: string[];
  /** The pattern's own special stitches, by id (`own:…`): copies travel with the pattern; the built-in ones aren't stored. */
  specialDefs?: Record<string, SpecialDef>;
  /** No partial stitches in this pattern: the toolbar hides them (SPEC §15.63). */
  noPartials?: boolean;
  /** No French knots in this pattern: the key form offers none (SPEC §15.63). */
  noKnots?: boolean;
  /** No backstitch in this pattern: the key form offers none (SPEC §15.63). */
  noBack?: boolean;
  layers: Layers;
  /** Fields of the file this app doesn't know (a newer app's): written back as they came (B69 M10). */
  extra?: Record<string, unknown>;
  /** Active work time in ms (SPEC §15.17). Counted by the editor, never edited by hand, not part of undo. */
  spent: number;
  /**
   * Symbol matching (SPEC §15.11): photo examples learned per key entry, by `sampleKey` ("thread|dmc:310|full"),
   * base64 grey patches. Optional; not part of undo.
   */
  samples?: Record<string, string[]>;
}

export interface Size {
  w: number;
  h: number;
}
export interface Point {
  x: number;
  y: number;
}
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
