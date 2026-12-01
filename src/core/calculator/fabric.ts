import { CANVAS_COUNTS, FABRIC_COUNTS, perInch } from "../pattern/createPattern";
import type { BaseId, Pattern } from "../pattern/types";

/*
 * What a pattern is stitched on and how much of it is needed (SPEC §15.67). A base has a thickness — the floss goes
 * through it at every hole — and fabric is cut with spare around the design, while a plastic or wooden blank is used
 * as it comes.
 */

export interface Base {
  id: BaseId;
  /** Thickness in mm, unless the pattern says otherwise. */
  thickness: number;
  /** The counts offered first; the fabric list follows (an unusual count is allowed). */
  counts: readonly number[];
  /** Cut from a piece, with spare on each side (fabric), or used as it is (a blank). */
  cut: boolean;
}

export const BASES: Readonly<Record<BaseId, Base>> = {
  fabric: { id: "fabric", thickness: 0.6, counts: FABRIC_COUNTS, cut: true },
  plastic: { id: "plastic", thickness: 1.2, counts: [...CANVAS_COUNTS, 14], cut: false },
  wood: { id: "wood", thickness: 3, counts: [14, 16], cut: false },
};
export const BASE_IDS = Object.keys(BASES) as BaseId[];
export const isBaseId = (v: unknown): v is BaseId => typeof v === "string" && v in BASES;

/** The counts to offer for a base: its own first, then the fabric list. */
export const countsFor = (base: BaseId): number[] => [...new Set([...BASES[base].counts, ...FABRIC_COUNTS])];

export const DEFAULT_MARGIN = 5;
export const DEFAULT_EASE = 10;
export const DEFAULT_TAILS = 15;

/** The ranges a setting is kept in: anything outside is dropped (the default applies). */
export const LIMITS = { thickness: [0.1, 10], margin: [0, 30], ease: [0, 100], tails: [0, 60] } as const;
export type SettingId = keyof typeof LIMITS;
/** The numbers a pattern may keep (absent: the defaults). */
export const SETTING_IDS = Object.keys(LIMITS) as SettingId[];

/** A setting as read from a file or typed in: a number in range, else nothing. */
export function cleanSetting(id: SettingId, v: unknown): number | undefined {
  const [min, max] = LIMITS[id];
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : undefined;
}

/** Everything the sums need, with the defaults filled in. */
export interface CalcSettings {
  base: BaseId;
  /** Stitches per inch (over 2 already folded in). */
  count: number;
  /** One cell, mm. */
  cell: number;
  /** mm. */
  thickness: number;
  /** cm a side; 0 on a blank. */
  margin: number;
  /** %. */
  ease: number;
  /** %. */
  tails: number;
}

export function calcSettings(p: Pick<Pattern, "count" | "base" | "thickness" | "margin" | "ease" | "tails">): CalcSettings {
  const base = BASES[p.base ?? "fabric"], count = perInch(p.count) || 14;
  return {
    base: base.id,
    count,
    cell: 25.4 / count,
    thickness: p.thickness ?? base.thickness,
    margin: base.cut ? (p.margin ?? DEFAULT_MARGIN) : 0,
    ease: p.ease ?? DEFAULT_EASE,
    tails: p.tails ?? DEFAULT_TAILS,
  };
}

export interface FabricSizes {
  /** The design, cm. */
  design: { w: number; h: number };
  /** What to cut (design + margins), cm; the same as the design on a blank. */
  cut: { w: number; h: number };
  /** A blank's holes: one more than the stitches each way. */
  holes: { w: number; h: number };
}

export function fabricSizes(p: Pick<Pattern, "w" | "h" | "count" | "base" | "margin">): FabricSizes {
  const m = calcSettings(p), cm = (n: number) => (n * m.cell) / 10;
  const design = { w: cm(p.w), h: cm(p.h) };
  return { design, cut: { w: design.w + 2 * m.margin, h: design.h + 2 * m.margin }, holes: { w: p.w + 1, h: p.h + 1 } };
}
