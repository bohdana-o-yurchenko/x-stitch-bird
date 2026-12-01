import { skeinMetres } from "../calculator/skeins";
import type { ColorEntry } from "../color/colorEntry";

/*
 * My stash (SPEC §15.70): what one has, one entry per floss colour, per bead colour (and Preciosa size), per piece of
 * fabric. Amounts are kept as they were added — skeins, metres, scraps; packs, grams, loose beads, scraps; a piece's
 * size — and turned into usable metres / beads only for the sums. Pure: the editor stores, the pages show.
 */

/** Floss leftovers shorter than a metre ("залишки"): each counts as half a metre for "is there enough?" (decided 2026-12-01). */
export const SCRAP_METRES = 0.5;
/** Seed bead leftovers ("залишки", usually 10–50 beads): counted as this many. */
export const SCRAP_BEADS = 30;
/** Beads that come this many or fewer to a pack are big (Treasures, pebbles, bugles): counted by piece. */
export const BY_PIECE_PACK = 40;

/** Preciosa sizes and beads per gram (≈, from a size table credited to Preciosa — to check against its infocard). */
export const PRECIOSA_SIZES = { "6/0": 13, "8/0": 42, "10/0": 91, "11/0": 130 } as const;
export type PreciosaSize = keyof typeof PRECIOSA_SIZES;
export const DEFAULT_PRECIOSA_SIZE: PreciosaSize = "10/0";
const isPreciosaSize = (v: unknown): v is PreciosaSize => typeof v === "string" && v in PRECIOSA_SIZES;

/** The usual pre-cut pieces, cm (decided 2026-12-01: these three, cm only). */
export const FABRIC_CUTS: readonly (readonly [number, number])[] = [[25, 35], [35, 50], [50, 70]];

export interface ThreadStash {
  id: string;
  what: "thread";
  /** The colour's id: `dmc:310`, `anchor:403`, `custom:…`. */
  ref: string;
  skeins: number;
  /** Loose metres (cut from a skein, "1 м"). */
  metres: number;
  /** Leftovers under a metre. */
  scraps: number;
  note?: string;
}

export interface BeadStash {
  id: string;
  what: "bead";
  ref: string;
  packs: number;
  /** Beads counted by piece, or loose. */
  loose: number;
  /** Leftovers of seed beads (≈ SCRAP_BEADS each). */
  scraps: number;
  /** Sold by weight (Preciosa): grams, and the size they are. */
  grams?: number;
  size?: PreciosaSize;
  note?: string;
}

export interface FabricStash {
  id: string;
  what: "fabric";
  /** The fabric's id (catalogue or one's own). */
  ref: string;
  /** The piece, cm. */
  w: number;
  h: number;
  note?: string;
}

export type StashItem = ThreadStash | BeadStash | FabricStash;

const int = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 9999 ? v : null);
const num = (v: unknown, max = 9999) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v * 100) / 100 : null);
const REF = /^[\w:./+@-]{1,120}$/;
const ID = /^stash:[\w:./+@~-]{1,140}$/;

/** A stash entry as stored, cleaned; null when it isn't one. */
export function cleanStashItem(v: unknown): StashItem | null {
  const x = v as Record<string, unknown> | null;
  if (!x || typeof x !== "object" || typeof x.id !== "string" || !ID.test(x.id) || typeof x.ref !== "string" || !REF.test(x.ref)) return null;
  const note = typeof x.note === "string" && x.note.trim() ? { note: x.note.trim().slice(0, 200) } : {};
  if (x.what === "thread") {
    const skeins = int(x.skeins), metres = num(x.metres), scraps = int(x.scraps);
    return skeins === null || metres === null || scraps === null ? null : { id: x.id, what: "thread", ref: x.ref, skeins, metres, scraps, ...note };
  }
  if (x.what === "bead") {
    const packs = int(x.packs), loose = int(x.loose ?? 0), scraps = int(x.scraps ?? 0), grams = x.grams === undefined ? undefined : num(x.grams);
    if (packs === null || loose === null || scraps === null || grams === null || (x.size !== undefined && !isPreciosaSize(x.size))) return null;
    return { id: x.id, what: "bead", ref: x.ref, packs, loose, scraps, ...(grams !== undefined ? { grams } : {}), ...(isPreciosaSize(x.size) ? { size: x.size } : {}), ...note };
  }
  if (x.what === "fabric") {
    const w = num(x.w, 1000), h = num(x.h, 1000);
    return !w || !h ? null : { id: x.id, what: "fabric", ref: x.ref, w, h, ...note };
  }
  return null;
}

/** The one entry of a floss or bead colour (and Preciosa size); a fabric piece has its own. */
export const stashId = (ref: string, size?: PreciosaSize) => `stash:${ref}${size ? `@${size}` : ""}`;
export const newPieceId = (ref: string) => `stash:${ref}~${Math.random().toString(36).slice(2, 8)}`;

export const emptyThread = (ref: string): ThreadStash => ({ id: stashId(ref), what: "thread", ref, skeins: 0, metres: 0, scraps: 0 });
export const emptyBead = (ref: string, size?: PreciosaSize): BeadStash => ({ id: stashId(ref, size), what: "bead", ref, packs: 0, loose: 0, scraps: 0, ...(size ? { size, grams: 0 } : {}) });

/** How a bead is counted: by piece (big ones), by weight (Preciosa) or by packs and leftovers (seed beads). */
export function beadUnit(e: Pick<ColorEntry, "brand" | "pack">): "piece" | "weight" | "pack" {
  if (e.brand === "Preciosa") return "weight";
  return e.pack !== undefined && e.pack <= BY_PIECE_PACK ? "piece" : "pack";
}

/** The quick steps the stash offers for an item: what "+" adds, what "−" takes. */
export type StashStep = "skein" | "metre" | "scrap" | "pack" | "piece" | "grams5" | "grams10";

export function stepsFor(item: StashItem, e: Pick<ColorEntry, "brand" | "pack"> | undefined): StashStep[] {
  if (item.what === "thread") return ["skein", "metre", "scrap"];
  if (item.what === "bead") {
    const unit = e ? beadUnit(e) : "pack";
    return unit === "weight" ? ["grams5", "grams10", "scrap"] : unit === "piece" ? ["piece", "pack"] : ["pack", "scrap"];
  }
  return [];
}

/** The item with `n` (±) of a step; amounts never go below 0. */
export function step(item: ThreadStash | BeadStash, s: StashStep, n = 1): ThreadStash | BeadStash {
  const add = (v: number, d: number) => Math.max(0, Math.round((v + d) * 100) / 100);
  if (item.what === "thread") {
    if (s === "skein") return { ...item, skeins: add(item.skeins, n) };
    if (s === "metre") return { ...item, metres: add(item.metres, n) };
    if (s === "scrap") return { ...item, scraps: add(item.scraps, n) };
    return item;
  }
  if (s === "pack") return { ...item, packs: add(item.packs, n) };
  if (s === "piece") return { ...item, loose: add(item.loose, n) };
  if (s === "scrap") return { ...item, scraps: add(item.scraps, n) };
  if (s === "grams5" || s === "grams10") return { ...item, grams: add(item.grams ?? 0, n * (s === "grams5" ? 5 : 10)) };
  return item;
}

/** Nothing left: the entry can go. */
export const isEmpty = (item: StashItem) =>
  item.what === "thread" ? !item.skeins && !item.metres && !item.scraps : item.what === "bead" ? !item.packs && !item.loose && !item.scraps && !item.grams : false;

/** Usable metres of six-strand floss. */
export const threadMetres = (item: ThreadStash, e: Pick<ColorEntry, "brand"> | undefined) =>
  item.skeins * (e ? skeinMetres(e) : 8) + item.metres + item.scraps * SCRAP_METRES;

/** Usable beads (≈ for scraps and grams). */
export const beadCount = (item: BeadStash, e: Pick<ColorEntry, "pack"> | undefined) =>
  item.packs * (e?.pack ?? 0) + item.loose + item.scraps * SCRAP_BEADS + Math.floor((item.grams ?? 0) * PRECIOSA_SIZES[item.size ?? DEFAULT_PRECIOSA_SIZE]);

/** One stash entry's amount, as parts to say: [["skein", 2], ["metre", 1], ["scrap", 1]] — zeros left out. */
export function amountParts(item: StashItem): [StashStep | "grams" | "bead", number][] {
  if (item.what === "thread") return ([["skein", item.skeins], ["metre", item.metres], ["scrap", item.scraps]] as [StashStep, number][]).filter(([, n]) => n > 0);
  if (item.what === "bead") return ([["pack", item.packs], ["grams", item.grams ?? 0], ["bead", item.loose], ["scrap", item.scraps]] as [StashStep | "grams" | "bead", number][]).filter(([, n]) => n > 0);
  return [];
}
