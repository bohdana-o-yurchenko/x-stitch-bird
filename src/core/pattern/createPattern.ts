import type { GridNumbering, Layers, Pattern } from "./types";

export const DEFAULT_FABRIC = "#F7F4EC";
export const DEFAULT_GRID: GridNumbering = { x0: 1, y0: 1, label: 10, fromCentre: false };
/** Fabric counts offered (SPEC §9.3 item 4): Aida 11–18, the rest over 1. 14.01 / 16.01 (over 2) are legacy only. */
export const FABRIC_COUNTS: readonly number[] = [11, 14, 16, 18, 20, 24, 25, 28, 32, 36];
/** Counts no longer offered but kept by patterns (and files) that use them: 31 over 1 became 32 over 1. */
export const LEGACY_FABRIC_COUNTS: readonly number[] = [31];
/**
 * Stitches per inch for a pattern's count: the count itself (12.5 for 25 ct over 2), but the legacy codes 14.01 /
 * 16.01 ("28 / 32 ct over 2") are 14 and 16.
 */
export const perInch = (count: number): number => (count === 14.01 || count === 16.01 ? Math.floor(count) : count);
/** Plastic canvas counts not woven as fabric (SPEC §15.67). */
export const CANVAS_COUNTS: readonly number[] = [7, 10];
/** Counts an imported file keeps; anything else becomes 14. */
export const importedCount = (n: number): number => ([...FABRIC_COUNTS, ...CANVAS_COUNTS, ...LEGACY_FABRIC_COUNTS].includes(n) ? n : 14);
export const MIN_SIZE = 5;
export const MAX_SIZE = 1000;

export const newPatternId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "p" + Date.now().toString(36);

export const emptyLayers = (w: number, h: number): Layers => ({
  stitches: new Uint16Array(w * h),
  beads: new Uint16Array(w * h),
  partials: new Map(),
  segments: [],
  knots: [],
  ambiguous: new Set(),
  specials: [],
});

export function createPattern(w = 80, h = 80, name = "Untitled pattern"): Pattern {
  return {
    id: newPatternId(),
    name,
    w,
    h,
    count: 14,
    strands: 2,
    fabric: DEFAULT_FABRIC,
    meta: {},
    grid: { ...DEFAULT_GRID },
    key: [null],
    blends: {},
    combos: {},
    customs: {},
    layers: emptyLayers(w, h),
    spent: 0,
  };
}

export const clampSize = (v: unknown, min = MIN_SIZE, max = MAX_SIZE): number =>
  Math.max(min, Math.min(max, Math.round(Number(v)) || min));

/** Short unique id for blends, combos and custom colours. */
export const shortId = (prefix: string): string =>
  `${prefix}:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
