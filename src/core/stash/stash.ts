import { skeinMetres } from "../calculator/skeins";
import type { ColorEntry } from "../color/colorEntry";
import { canonicalFabricId } from "../fabrics/fabrics";
import { fields, keepUnknown } from "../items/unknown";

/*
 * My stash (SPEC §15.70): what one has, one entry per floss colour, per bead colour (and Preciosa size), per piece of
 * fabric. Amounts are kept as they were added — skeins and metres; packs, grams, loose beads, scraps; a piece's
 * size — and turned into usable metres / beads only for the sums. Pure: the editor stores, the pages show.
 */

/** Floss has no "leftovers": a short length is added as half a metre (decided 2026-12-01). */
export const HALF_METRE = 0.5;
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
  /** Loose metres (cut from a skein, "1 м", "0.5 м"). */
  metres: number;
  /** Ordered, not arrived yet (SPEC §15.73): skeins, or metres (rarely). */
  ordered?: { skeins?: number; metres?: number };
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
  /** Ordered, not arrived yet: packs, beads (big ones), grams (Preciosa). */
  ordered?: { packs?: number; loose?: number; grams?: number };
}

export interface FabricStash {
  id: string;
  what: "fabric";
  /** The fabric's id (catalogue or one's own). */
  ref: string;
  /** The piece, cm. */
  w: number;
  h: number;
  /** Ordered, not arrived yet. */
  ordered?: true;
}

export type StashItem = ThreadStash | BeadStash | FabricStash;

const int = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 9999 ? v : null);
const num = (v: unknown, max = 9999) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v * 100) / 100 : null);
const REF = /^[\w:./+@-]{1,120}$/;
const ID = /^stash:[\w:./+@~-]{1,140}$/;

/** What's on its way, cleaned: undefined when none (or all zero), null when it isn't one. */
function cleanOrdered<K extends string>(v: unknown, fields: Record<K, (x: unknown) => number | null>): Partial<Record<K, number>> | undefined | null {
  if (v === undefined || v === null) return undefined;
  if (typeof v !== "object" || Array.isArray(v)) return null;
  const out: Partial<Record<K, number>> = {};
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
    const clean = (fields as Record<string, (x: unknown) => number | null>)[k];
    const n = clean?.(x);
    if (n === null || n === undefined) return null;
    if (n > 0) out[k as K] = n;
  }
  return Object.keys(out).length ? out : undefined;
}

// `orderedAt`: an order's date, `note`: now a note of its own (core/notes) — no longer kept, named so the cleaner drops them
const STASH_FIELDS = fields("id", "what", "ref", "skeins", "metres", "scraps", "packs", "loose", "grams", "size", "w", "h", "ordered", "orderedAt", "note");

/** A stash entry as stored, cleaned; null when it isn't one. Fields of a newer app are kept (B68 §7.5). */
export function cleanStashItem(v: unknown): StashItem | null {
  const item = cleanStashFields(v);
  return item && keepUnknown(v, item, STASH_FIELDS);
}

function cleanStashFields(v: unknown): StashItem | null {
  const x = v as Record<string, unknown> | null;
  if (!x || typeof x !== "object" || typeof x.id !== "string" || !ID.test(x.id) || typeof x.ref !== "string" || !REF.test(x.ref)) return null;
  if (x.what === "thread") {
    const skeins = int(x.skeins), metres = num(x.metres), ordered = cleanOrdered(x.ordered, { skeins: int, metres: num });
    return skeins === null || metres === null || ordered === null ? null : { id: x.id, what: "thread", ref: x.ref, skeins, metres, ...(ordered ? { ordered } : {}) };
  }
  if (x.what === "bead") {
    const packs = int(x.packs), loose = int(x.loose ?? 0), scraps = int(x.scraps ?? 0), grams = x.grams === undefined ? undefined : num(x.grams);
    const ordered = cleanOrdered(x.ordered, { packs: int, loose: int, grams: num });
    if (packs === null || loose === null || scraps === null || grams === null || ordered === null || (x.size !== undefined && !isPreciosaSize(x.size))) return null;
    return { id: x.id, what: "bead", ref: x.ref, packs, loose, scraps, ...(grams !== undefined ? { grams } : {}), ...(isPreciosaSize(x.size) ? { size: x.size } : {}), ...(ordered ? { ordered } : {}) };
  }
  if (x.what === "fabric") {
    const w = num(x.w, 1000), h = num(x.h, 1000);
    return !w || !h ? null : { id: x.id, what: "fabric", ref: canonicalFabricId(x.ref), w, h, ...(x.ordered === true ? { ordered: true as const } : {}) };
  }
  return null;
}

/** The one entry of a floss or bead colour (and Preciosa size); a fabric piece has its own. */
export const stashId = (ref: string, size?: PreciosaSize) => `stash:${ref}${size ? `@${size}` : ""}`;
export const newPieceId = (ref: string) => `stash:${ref}~${Math.random().toString(36).slice(2, 8)}`;

export const emptyThread = (ref: string): ThreadStash => ({ id: stashId(ref), what: "thread", ref, skeins: 0, metres: 0 });
export const emptyBead = (ref: string, size?: PreciosaSize): BeadStash => ({ id: stashId(ref, size), what: "bead", ref, packs: 0, loose: 0, scraps: 0, ...(size ? { size, grams: 0 } : {}) });

/** How a bead is counted: by piece (big ones), by weight (Preciosa) or by packs and leftovers (seed beads). */
export function beadUnit(e: Pick<ColorEntry, "brand" | "pack">): "piece" | "weight" | "pack" {
  if (e.brand === "Preciosa") return "weight";
  return e.pack !== undefined && e.pack <= BY_PIECE_PACK ? "piece" : "pack";
}

/** The quick steps the stash offers for an item: what "+" adds, what "−" takes. */
export type StashStep = "skein" | "metre" | "half" | "scrap" | "pack" | "piece" | "grams5" | "grams10";

export function stepsFor(item: StashItem, e: Pick<ColorEntry, "brand" | "pack"> | undefined): StashStep[] {
  if (item.what === "thread") return ["skein", "metre", "half"];
  if (item.what === "bead") {
    const unit = e ? beadUnit(e) : "pack";
    return unit === "weight" ? ["grams5", "grams10", "scrap"] : unit === "piece" ? ["piece", "pack"] : ["pack", "scrap"];
  }
  return [];
}

/** What the steps look up: a floss's brand (its skein's length), a bead's pack. */
type Of = Partial<Pick<ColorEntry, "brand" | "pack">>;
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Metres taken (below 0: none left): the loose ones first, then a skein is opened — what's left of it is loose. */
function takeMetres(item: ThreadStash, metres: number, e: Of | undefined): ThreadStash {
  let { skeins, metres: loose } = item;
  while (loose < metres && skeins > 0) {
    skeins--;
    loose += skeinMetres({ brand: e?.brand ?? "" });
  }
  return { ...item, skeins, metres: Math.max(0, r2(loose - metres)) };
}

/** Beads taken: the loose ones first, then a pack (of a known size) is opened, then out of the grams (by the size). */
function takeBeads(item: BeadStash, n: number, e: Of | undefined): BeadStash {
  let { packs, loose } = item;
  while (loose < n && packs > 0 && e?.pack) {
    packs--;
    loose += e.pack;
  }
  const left = Math.max(0, n - loose);
  const grams = item.grams && left ? { grams: Math.max(0, r2(item.grams - left / PRECIOSA_SIZES[item.size ?? DEFAULT_PRECIOSA_SIZE])) } : {};
  return { ...item, packs, loose: Math.max(0, loose - n), ...grams };
}

/**
 * The item with `n` (±) of a step; amounts never go below 0. Taking a part of a whole opens it: 1 m of one skein leaves
 * 7 m of it.
 */
export function step(item: ThreadStash | BeadStash, s: StashStep, n = 1, e?: Of): ThreadStash | BeadStash {
  const add = (v: number, d: number) => Math.max(0, r2(v + d));
  if (item.what === "thread") {
    if (s === "skein") return { ...item, skeins: add(item.skeins, n) };
    if (s !== "metre" && s !== "half") return item;
    const metres = n * (s === "half" ? HALF_METRE : 1);
    return metres < 0 ? takeMetres(item, -metres, e) : { ...item, metres: add(item.metres, metres) };
  }
  if (s === "pack") return { ...item, packs: add(item.packs, n) };
  if (s === "piece") return n < 0 ? takeBeads(item, -n, e) : { ...item, loose: add(item.loose, n) };
  if (s === "scrap") {
    if (n >= 0) return { ...item, scraps: add(item.scraps, n) };
    // the leftovers first, then the rest of it from what else there is
    const left = Math.min(item.scraps, -n), rest = -n - left, without = { ...item, scraps: item.scraps - left };
    return rest ? takeBeads(without, Math.round(rest * SCRAP_BEADS), e) : without;
  }
  if (s === "grams5" || s === "grams10") return { ...item, grams: add(item.grams ?? 0, n * (s === "grams5" ? 5 : 10)) };
  return item;
}

/**
 * An amount set to exactly `n`: the steps that make it, and the entry after them (which is what is kept: that number, whatever
 * another device did meanwhile). `whole`: n skeins (packs; grams of beads sold by weight) and nothing loose. `part`: n metres
 * (beads) beside the wholes there are — never opening one. No steps: it's that already.
 */
export function exactly(item: ThreadStash | BeadStash, part: "whole" | "part", n: number, e?: Of): { steps: [StashStep, number][]; item: ThreadStash | BeadStash } {
  const to = Math.max(0, n), loose = part === "part" ? to : 0;
  const steps: [StashStep, number][] = item.what === "thread"
    ? [["metre", r2(loose - item.metres)]]
    : [["scrap", -item.scraps], ["piece", loose - item.loose]];
  if (part === "whole") {
    if (item.what === "thread") steps.push(["skein", to - item.skeins]);
    else if (item.size || (e?.brand && beadUnit({ brand: e.brand, pack: e.pack }) === "weight")) steps.push(["grams5", (to - (item.grams ?? 0)) / 5]);
    else steps.push(["pack", to - item.packs]);
  }
  const real = steps.filter(([, by]) => by !== 0);
  return { steps: real, item: real.reduce((i, [s, by]) => step(i, s, by, e), item) };
}

/** There's something to take this step from — a whole can be opened for a part of it. */
export function canTake(item: StashItem, s: StashStep, e?: Of): boolean {
  if (item.what === "thread") return s === "skein" ? item.skeins > 0 : item.metres > 0 || item.skeins > 0;
  if (item.what !== "bead") return false;
  const openable = item.loose > 0 || (item.packs > 0 && !!e?.pack);
  if (s === "pack") return item.packs > 0;
  if (s === "piece") return openable;
  if (s === "scrap") return item.scraps > 0 || openable || (item.grams ?? 0) > 0;
  return (item.grams ?? 0) > 0;
}

/** Nothing left: the entry can go. */
export const isEmpty = (item: StashItem) =>
  item.what !== "fabric" && item.ordered ? false :
  item.what === "thread" ? !item.skeins && !item.metres : item.what === "bead" ? !item.packs && !item.loose && !item.scraps && !item.grams : false;

/** Usable metres of six-strand floss. */
export const threadMetres = (item: ThreadStash, e: Pick<ColorEntry, "brand"> | undefined) =>
  item.skeins * (e ? skeinMetres(e) : 8) + item.metres;

/** Usable beads (≈ for scraps and grams). */
export const beadCount = (item: BeadStash, e: Pick<ColorEntry, "pack"> | undefined) =>
  item.packs * (e?.pack ?? 0) + item.loose + item.scraps * SCRAP_BEADS + Math.floor((item.grams ?? 0) * PRECIOSA_SIZES[item.size ?? DEFAULT_PRECIOSA_SIZE]);

/** One stash entry's amount, as parts to say: [["skein", 2], ["metre", 1.5]] — zeros left out; loose beads are one number. */
export function amountParts(item: StashItem): [StashStep | "grams" | "bead", number][] {
  if (item.what === "thread") return ([["skein", item.skeins], ["metre", item.metres]] as [StashStep, number][]).filter(([, n]) => n > 0);
  if (item.what === "bead") return ([["pack", item.packs], ["grams", item.grams ?? 0], ["bead", item.loose + item.scraps * SCRAP_BEADS]] as [StashStep | "grams" | "bead", number][]).filter(([, n]) => n > 0);
  return [];
}

// ——— on its way (SPEC §15.73) ———

const withoutOrder = <T extends { ordered?: unknown }>(item: T): T => {
  const copy = { ...item };
  delete copy.ordered;
  return copy;
};

/** Metres of floss on its way. */
export const orderedMetres = (item: ThreadStash, e: Pick<ColorEntry, "brand"> | undefined) =>
  (item.ordered?.skeins ?? 0) * (e ? skeinMetres(e) : 8) + (item.ordered?.metres ?? 0);

/** Beads on its way (≈ for grams). */
export const orderedBeads = (item: BeadStash, e: Pick<ColorEntry, "pack"> | undefined) =>
  (item.ordered?.packs ?? 0) * (e?.pack ?? 0) + (item.ordered?.loose ?? 0) + Math.floor((item.ordered?.grams ?? 0) * PRECIOSA_SIZES[item.size ?? DEFAULT_PRECIOSA_SIZE]);

/** The entry with more ordered (in the units shops sell). */
export function addOrdered<T extends ThreadStash | BeadStash>(item: T, more: NonNullable<T["ordered"]>): T {
  const ordered: Record<string, number> = { ...(item.ordered ?? {}) };
  for (const [k, n] of Object.entries(more as Record<string, number>)) ordered[k] = Math.round(((ordered[k] ?? 0) + n) * 100) / 100;
  const kept = Object.fromEntries(Object.entries(ordered).filter(([, n]) => n > 0));
  return Object.keys(kept).length ? { ...item, ordered: kept } : withoutOrder(item);
}

/** The entry with more of it there (bought, or come): in the units shops sell. */
export function addHave<T extends ThreadStash | BeadStash>(item: T, more: NonNullable<T["ordered"]>): T {
  if (item.what === "thread") {
    const t = more as NonNullable<ThreadStash["ordered"]>;
    return { ...item, skeins: item.skeins + (t.skeins ?? 0), metres: r2(item.metres + (t.metres ?? 0)) };
  }
  const b = more as NonNullable<BeadStash["ordered"]>, bead = item as BeadStash;
  return { ...item, packs: bead.packs + (b.packs ?? 0), loose: bead.loose + (b.loose ?? 0), ...(b.grams ? { grams: r2((bead.grams ?? 0) + b.grams) } : {}) };
}

/** It came: what was on its way goes into the stash. */
export function receive<T extends ThreadStash | BeadStash>(item: T): T {
  const o = item.ordered;
  return o ? addHave(withoutOrder(item), o as NonNullable<T["ordered"]>) : item;
}

/** Nothing on its way any more (the order was cancelled). */
export const cancelOrder = <T extends ThreadStash | BeadStash>(item: T): T => withoutOrder(item);

