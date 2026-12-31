import { LAYERS, layerHandler } from "../../layers/registry";
import type { KeyMap } from "../../layers/types";
import { isClear } from "../../pattern/cloth";
import { DEFAULT_GRID } from "../../pattern/createPattern";
import type { CustomColor, KeyEntry, LayerId, Pattern, SpecialDef } from "../../pattern/types";
import { SETTING_IDS } from "../../calculator/fabric";
import type { AppId } from "../brand";

/** Stitchwork JSON document. v4 only adds optional fields to v3 (SPEC §9.3, §15). */
export interface PatternFile {
  /** "xbird"; files written before B68 R4b say "stitchwork" — both read. */
  app: AppId;
  /** Pattern-data schema shared with the single-file app (v1–v4). */
  v: number;
  /** .xbird file format version (XBIRD_VERSION); files without it are version 1. */
  xbird?: number;
  id: string;
  name: string;
  w: number;
  h: number;
  count: number;
  strands: number;
  fabric: string;
  /** What it is stitched on, its thickness, the fabric's margins, the calculator's ease and tails (SPEC §15.67). */
  base?: Pattern["base"];
  /** The real fabric it's meant for (SPEC §15.69). */
  fabricRef?: Pattern["fabricRef"];
  /** The cloth is transparent (SPEC §15.69): on the screen it has the look's tone. `fabric` holds the cream older apps show. */
  clearCloth?: true;
  thickness?: number;
  margin?: number;
  ease?: number;
  tails?: number;
  pal: KeyEntry[];
  blends: Pattern["blends"];
  combos: Pattern["combos"];
  customs: Record<string, CustomColor>;
  s: string;
  b: string;
  back: number[][];
  meta?: Pattern["meta"];
  /** Thread brands chosen for the pattern (SPEC §15.28); absent = DMC. */
  brands?: string[];
  onlyBrand?: boolean;
  /** Bead brands chosen for the pattern (SPEC §15.31); absent = all built-in. */
  beadBrands?: string[];
  onlyBeadBrand?: boolean;
  noBeads?: boolean;
  grid?: Pattern["grid"];
  part?: unknown[];
  knots?: number[][];
  amb?: number[];
  refs?: unknown[];
  underlay?: unknown;
  /** Active work time in whole seconds. */
  spent?: number;
  /** Symbol matching: learned photo examples per key entry (SPEC §15.11). Optional; older apps ignore it. */
  samples?: Record<string, string[]>;
  /** Special stitches on the chart (SPEC §15.58): `[x, y, w, h, key, stitch id, …turn]`. */
  specialStitches?: unknown[];
  /** Special stitches the key form offers (built-in and own ids); absent: special stitches are off. */
  specialsOn?: string[];
  /** The pattern's own special stitches (drawn by the user, read from a file); the built-in ones aren't written. */
  specialDefs?: SpecialDef[];
  /** No partial stitches: the toolbar hides them. */
  noPartials?: boolean;
  /** No French knots: the key form offers none. */
  noKnots?: boolean;
  /** No backstitch: the key form offers none. */
  noBack?: boolean;
  /** The pattern's versions (automatic snapshots), oldest first; only in .xbird files. */
  versions?: FileVersion[];
  /** When a .xbird was made (ms): tells an older copy of a pattern one has from a newer one (SPEC §15.43). */
  saved?: number;
}

/** A version inside a .xbird file: the pattern as it was then, without pictures or nested versions. */
export interface FileVersion {
  time: number;
  reason: string;
  doc: PatternFile;
}

export const FORMAT_VERSION = 4;

/**
 * The .xbird file format version (.claude/skills/release/RELEASING.md). Raise it only when older apps would draw the pattern wrong —
 * they then refuse the file — and add the matching step to XBIRD_MIGRATIONS in parse.ts so older files keep opening.
 * An optional field never raises it: apps keep what they don't know (`Pattern.extra`). Files without it are 1.
 */
export const XBIRD_VERSION = 1;

/** Every field of a file this app reads (typed so a new one can't be left out); anything else is kept as it came. */
const KNOWN: Record<keyof PatternFile, true> = {
  app: true, v: true, xbird: true, id: true, name: true, w: true, h: true, count: true, strands: true, fabric: true,
  base: true, fabricRef: true, clearCloth: true, thickness: true, margin: true, ease: true, tails: true, pal: true, blends: true,
  combos: true, customs: true, s: true, b: true, back: true, meta: true, brands: true, onlyBrand: true,
  beadBrands: true, onlyBeadBrand: true, noBeads: true, grid: true, part: true, knots: true, amb: true, refs: true,
  underlay: true, spent: true, samples: true, specialStitches: true, specialsOn: true, specialDefs: true,
  noPartials: true, noKnots: true, noBack: true, versions: true, saved: true,
};
/** …and the names development builds of 2.4.0 used for special stitches. */
const OLD_NAMES = ["stamps", "stampDefs"];

/** The fields of a file this app doesn't know; undefined when none. */
export function unknownFields(d: object): Record<string, unknown> | undefined {
  const rest = Object.entries(d).filter(([k]) => !Object.hasOwn(KNOWN, k) && !OLD_NAMES.includes(k) && !LAYERS.some((l) => l.fileField === k));
  return rest.length ? Object.fromEntries(rest) : undefined;
}

/** Layer fields written only when the layer has content (partials, knots, ambiguous marks, special stitches…): from the registry. */
export const OPTIONAL_LAYER_FIELDS: readonly [string, LayerId][] = LAYERS.filter((l) => !l.alwaysWritten).map((l) => [l.fileField, l.id]);

export function serializePattern(p: Pattern): PatternFile {
  // the file stores the key without gaps: entry i in `pal` is key index i + 1
  const remap = new Map<number, number>();
  const pal: KeyEntry[] = [];
  p.key.forEach((e, i) => {
    if (!e || !i) return;
    pal.push(e);
    remap.set(i, pal.length);
  });
  const map: KeyMap = (k) => remap.get(k) ?? 0;
  const layer = (id: LayerId) => {
    const h = layerHandler(id);
    return h.serialize(h.get(p.layers), map);
  };
  const doc: PatternFile = {
    ...p.extra,
    app: "xbird",
    v: FORMAT_VERSION,
    id: p.id,
    name: p.name,
    w: p.w,
    h: p.h,
    count: p.count,
    strands: p.strands,
    fabric: p.fabric,
    pal,
    blends: p.blends,
    combos: p.combos,
    customs: Object.fromEntries(
      Object.entries(p.customs).map(([k, c]) => [k, { id: c.id, kind: c.kind, brand: c.brand, code: c.code, name: c.name, hex: c.hex, series: c.series }]),
    ),
    s: layer("stitches") as string,
    b: layer("beads") as string,
    back: layer("segments") as number[][],
  };
  if (Object.keys(p.meta).length) doc.meta = p.meta;
  if (p.base && p.base !== "fabric") doc.base = p.base;
  if (p.fabricRef) doc.fabricRef = { ...p.fabricRef };
  if (isClear(p)) doc.clearCloth = true;
  for (const f of SETTING_IDS) if (p[f] !== undefined) doc[f] = p[f];
  if (p.brands?.length && !(p.brands.length === 1 && p.brands[0] === "DMC")) doc.brands = [...p.brands];
  if (p.onlyBrand) doc.onlyBrand = true;
  if (p.beadBrands?.length) doc.beadBrands = [...p.beadBrands];
  if (p.onlyBeadBrand) doc.onlyBeadBrand = true;
  if (p.noBeads) doc.noBeads = true;
  if (JSON.stringify(p.grid) !== JSON.stringify(DEFAULT_GRID)) doc.grid = p.grid;
  if (p.spent >= 1000) doc.spent = Math.round(p.spent / 1000);
  if (p.samples && Object.keys(p.samples).length) doc.samples = p.samples;
  if (p.specialsOn) doc.specialsOn = [...p.specialsOn];
  // own special stitches (kept while the pattern has them, used or not)
  if (p.specialDefs && Object.keys(p.specialDefs).length) doc.specialDefs = Object.values(p.specialDefs).map((d) => ({ ...d, lines: d.lines.map((l) => ({ ...l })) }));
  if (p.noPartials) doc.noPartials = true;
  if (p.noKnots) doc.noKnots = true;
  if (p.noBack) doc.noBack = true;
  for (const [field, id] of OPTIONAL_LAYER_FIELDS) {
    const h = layerHandler(id);
    if (!h.isEmpty(h.get(p.layers))) (doc as unknown as Record<string, unknown>)[field] = layer(id);
  }
  return doc;
}
