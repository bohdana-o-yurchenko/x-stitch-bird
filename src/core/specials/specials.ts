import type { KeyEntry, Pattern, Segment, SpecialDef, SpecialLine, SpecialStitch } from "../pattern/types";
import { BUILT_IN_ENGLISH, BUILT_IN_SPECIALS } from "./builtIn";
import { NAME } from "../text/limits";

/**
 * Special stitches (SPEC §15.58): a key entry kind of its own (`special`), next to cross, backstitch, bead… Each is a
 * fixed block of cells and the straight stitches in it, in sewing order — a Smyrna cross, a Rhodes stitch, one drawn
 * by the user — placed with one click, turned a quarter at a time, never resized. Configured like backstitch: floss,
 * strands, line style, line colour. Drawn and exported as its lines (OXS has straight stitches only).
 */

export { BUILT_IN_SPECIALS };

const BUILT_IN = new Map(BUILT_IN_SPECIALS.map((d) => [d.id, d]));

/** Own special stitches' ids start with this; built-in ids never do. */
export const OWN_SPECIAL = "own:";
export const isBuiltInSpecial = (id: string) => BUILT_IN.has(id);

/** The largest special stitch, in cells each way. */
export const MAX_SPECIAL = 12;

type Defs = Pick<Pattern, "specialDefs">;

/** A special stitch by id: built in, or the pattern's own. */
export const specialDef = (p: Defs, id: string | undefined): SpecialDef | undefined => (id ? BUILT_IN.get(id) ?? p.specialDefs?.[id] : undefined);

/** A special stitch's name in English (files read by other apps): a built-in one's, or the name given one's own. */
export const specialName = (p: Defs, id: string | undefined): string =>
  (id && BUILT_IN_ENGLISH[id]) || specialDef(p, id)?.name || "special stitch";

/** Every special stitch the pattern knows: the built-in ones, then its own. */
export const availableSpecials = (p: Defs): SpecialDef[] => [...BUILT_IN_SPECIALS, ...Object.values(p.specialDefs ?? {})];

/** The special stitches the key uses. */
export const usedSpecials = (p: Pick<Pattern, "key">): Set<string> =>
  new Set(p.key.flatMap((e: KeyEntry | null) => (e?.t === "special" && e.special ? [e.special] : [])));

/** The pattern has special stitches turned on, or its key uses some. */
export const hasSpecials = (p: Pick<Pattern, "key" | "specialsOn">): boolean => !!p.specialsOn || usedSpecials(p).size > 0;

/** The special stitches the key form offers: the ones turned on, then any other the key uses; each one the pattern knows. */
export function specialsOn(p: Pick<Pattern, "key" | "specialsOn" | "specialDefs">): SpecialDef[] {
  const ids = [...new Set([...(p.specialsOn ?? []), ...usedSpecials(p)])];
  return ids.flatMap((id) => specialDef(p, id) ?? []);
}

const IDENTITY: [number, number, number, number] = [1, 0, 0, 1];

/** Quarter turns clockwise on screen (y down), 0–3, as the turn `m` of a placed stitch. */
export const QUARTER_TURNS: readonly [number, number, number, number][] = [IDENTITY, [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0]];
export const turnOf = (quarters: number) => QUARTER_TURNS[((quarters % 4) + 4) % 4]!;

/** Width and height of a special stitch's block when turned by `m` (a quarter turn swaps them). */
export const turnedSize = (d: Pick<SpecialDef, "w" | "h">, m: readonly number[] = IDENTITY) => (m[1] ? { w: d.h, h: d.w } : { w: d.w, h: d.h });

/** A special stitch of `def` with its top-left cell at (x, y), turned by `m`. */
export function placeSpecialAt(def: SpecialDef, x: number, y: number, k: number, m?: readonly number[]): SpecialStitch {
  const size = turnedSize(def, m);
  return { x, y, ...size, def: def.id, k, ...(m && !isIdentityTurn(m) ? { m: [...m] as SpecialStitch["m"] } : {}) };
}

/** The top-left cell of a block of `size` whose middle is on `cell` (the one under the pointer). */
export const specialOrigin = (size: { w: number; h: number }, cell: { x: number; y: number }) => ({ x: cell.x - Math.floor((size.w - 1) / 2), y: cell.y - Math.floor((size.h - 1) / 2) });

/** A placed special stitch's lines on the chart: its def's lines turned by `m` and moved onto its block. */
export function specialLines(s: SpecialStitch, def: SpecialDef): Segment[] {
  return turnedLines(def, s.m).map((l) => ({ x1: s.x + l.x1, y1: s.y + l.y1, x2: s.x + l.x2, y2: s.y + l.y2, k: s.k }));
}

/** A def's lines turned by `m`, from the turned block's top-left corner (in sewing order, directions kept). */
export function turnedLines(def: SpecialDef, m: readonly number[] = IDENTITY): SpecialLine[] {
  const [a, b, c, d] = m, size = turnedSize(def, m), cx = size.w / 2, cy = size.h / 2;
  const at = (x: number, y: number) => {
    const u = x - def.w / 2, v = y - def.h / 2;
    return [cx + a! * u + b! * v, cy + c! * u + d! * v] as const;
  };
  return def.lines.map((l) => {
    const [x1, y1] = at(l.x1, l.y1), [x2, y2] = at(l.x2, l.y2);
    return { x1: x1 + 0, y1: y1 + 0, x2: x2 + 0, y2: y2 + 0 };
  });
}

/** Composes two turns: `outer` after `inner`. */
export const composeTurn = (outer: readonly number[], inner: readonly number[] = IDENTITY): [number, number, number, number] => {
  const [a, b, c, d] = outer, [e, f, g, h] = inner;
  return [a! * e! + b! * g!, a! * f! + b! * h!, c! * e! + d! * g!, c! * f! + d! * h!];
};

export const isIdentityTurn = (m: readonly number[] | undefined) => !m || (m[0] === 1 && m[1] === 0 && m[2] === 0 && m[3] === 1);

const lineKey = (l: SpecialLine) => {
  const a = `${l.x1},${l.y1}`, b = `${l.x2},${l.y2}`;
  return a < b ? `${a} ${b}` : `${b} ${a}`;
};

/** The same drawing: the same block and the same stitches, whatever their order and direction. */
export function sameShape(a: Pick<SpecialDef, "w" | "h" | "lines">, b: Pick<SpecialDef, "w" | "h" | "lines">): boolean {
  if (a.w !== b.w || a.h !== b.h || a.lines.length !== b.lines.length) return false;
  const set = new Set(a.lines.map(lineKey));
  return b.lines.every((l) => set.has(lineKey(l)));
}

/** The very same stitch: the same drawing, sewn in the same order and directions. */
export const sameStitch = (a: Pick<SpecialDef, "w" | "h" | "lines">, b: Pick<SpecialDef, "w" | "h" | "lines">) =>
  a.w === b.w && a.h === b.h && JSON.stringify(a.lines) === JSON.stringify(b.lines);

/**
 * A special stitch drawn by the user (or read from a file), made safe: stitches on the half grid inside its block,
 * none of zero length, none twice; the order kept.
 */
export function cleanSpecialDef(raw: unknown): SpecialDef | null {
  const d = raw as Partial<SpecialDef> | null;
  if (!d || typeof d.id !== "string" || !d.id.startsWith(OWN_SPECIAL) || !Number.isInteger(d.w) || !Number.isInteger(d.h)) return null;
  const w = d.w!, h = d.h!;
  if (w < 1 || h < 1 || w > MAX_SPECIAL || h > MAX_SPECIAL || !Array.isArray(d.lines)) return null;
  const half = (n: unknown, max: number) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max && Number.isInteger(n * 2);
  const seen = new Set<string>(), lines: SpecialLine[] = [];
  for (const l of d.lines as SpecialLine[]) {
    if (!l || !half(l.x1, w) || !half(l.y1, h) || !half(l.x2, w) || !half(l.y2, h) || (l.x1 === l.x2 && l.y1 === l.y2)) continue;
    const key = lineKey(l);
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push({ x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2 });
  }
  if (!lines.length) return null;
  return { id: d.id, name: typeof d.name === "string" && d.name.trim() ? d.name.trim().slice(0, NAME) : "", w, h, lines };
}

/** The ids a pattern file lists as turned on, made safe: strings, each once. */
export const cleanSpecialsOn = (raw: unknown): string[] | undefined =>
  Array.isArray(raw) ? [...new Set(raw.filter((x): x is string => typeof x === "string" && !!x))] : undefined;
