import { libraryColor } from "../catalog/catalog";
import { skeinMetres } from "../calculator/skeins";
import type { ToBuy } from "../projects/plan";
import { sourceOf, type FabricNeed, type Project } from "../projects/projects";
import { DEFAULT_PRECIOSA_SIZE, FABRIC_CUTS, PRECIOSA_SIZES } from "./stash";
import type { Want } from "./wants";
import { fields, keepUnknown } from "../items/unknown";

/*
 * Prices (BACKLOG B56): what one usually pays, set for what is bought — never per colour. Floss by its brand, a
 * skein; beads by Mill Hill's series, a pack (Preciosa: a gram); fabric by the usual pre-cut piece. One currency.
 * A total says how many things had no price, rather than being quietly short. Pure: the editor stores, the pages show.
 */

export const CURRENCIES = ["UAH", "EUR", "USD", "GBP", "PLN"] as const;
export type Currency = (typeof CURRENCIES)[number];

export interface Prices {
  id: typeof PRICES_ID;
  currency: Currency;
  /** A skein, by floss brand ("DMC"). */
  floss: Record<string, number>;
  /** A pack, by bead series ("Mill Hill/Glass Seed Beads"); a gram, by weight brand ("Preciosa"). */
  beads: Record<string, number>;
  /** A piece, by pre-cut size ("35x50"). */
  fabric: Record<string, number>;
}

/** One record per account. */
export const PRICES_ID = "prices";
export const noPrices = (currency: Currency): Prices => ({ id: PRICES_ID, currency, floss: {}, beads: {}, fabric: {} });

const MAX_PRICE = 1_000_000;
const KEY = /^[^\n]{1,120}$/;

function cleanMap(v: unknown): Record<string, number> | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const out: Record<string, number> = {};
  for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 500)) {
    if (!KEY.test(k) || typeof x !== "number" || !Number.isFinite(x) || x <= 0 || x > MAX_PRICE) return null;
    out[k] = Math.round(x * 100) / 100;
  }
  return out;
}

const PRICES_FIELDS = fields("id", "currency", "floss", "beads", "fabric");

/** Prices as stored, cleaned; null when it isn't one. Fields of a newer app are kept (B68 §7.5). */
export function cleanPrices(v: unknown): Prices | null {
  const x = v as Record<string, unknown> | null;
  if (!x || typeof x !== "object" || x.id !== PRICES_ID || !(CURRENCIES as readonly unknown[]).includes(x.currency)) return null;
  const floss = cleanMap(x.floss), beads = cleanMap(x.beads), fabric = cleanMap(x.fabric);
  return floss && beads && fabric ? keepUnknown<Prices>(x, { id: PRICES_ID, currency: x.currency as Currency, floss, beads, fabric }, PRICES_FIELDS) : null;
}

// ——— one record per key (B68 017) ———

/** A price as its own record: `price:<floss|beads|fabric>:<key>`, or the currency, `price:currency`. */
export type PriceRecord = { id: "price:currency"; currency: Currency } | { id: string; table: "floss" | "beads" | "fabric"; key: string; value: number };
const TABLES = ["floss", "beads", "fabric"] as const;
export const priceId = (table: (typeof TABLES)[number], key: string) => `price:${table}:${key}`;
export const CURRENCY_ID = "price:currency";

/** A price record as stored, cleaned: one key's, the currency's — or the one record of before 017 (`prices`). */
export function cleanPriceRecord(v: unknown): PriceRecord | Prices | null {
  const x = v as Record<string, unknown> | null;
  if (!x || typeof x !== "object") return null;
  if (x.id === PRICES_ID) return cleanPrices(v);
  if (x.id === CURRENCY_ID) return (CURRENCIES as readonly unknown[]).includes(x.currency) ? keepUnknown<PriceRecord>(x, { id: CURRENCY_ID, currency: x.currency as Currency }, fields("id", "currency")) : null;
  const t = x.table as (typeof TABLES)[number];
  if (!TABLES.includes(t) || typeof x.key !== "string" || !KEY.test(x.key) || x.id !== priceId(t, x.key)) return null;
  const value = x.value;
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0 || value > MAX_PRICE) return null;
  return keepUnknown<PriceRecord>(x, { id: x.id, table: t, key: x.key, value: Math.round(value * 100) / 100 }, fields("id", "table", "key", "value"));
}

/** The one record of before split into its keys' (017): what the store and the server keep since. */
export function splitPrices(p: Prices): PriceRecord[] {
  return [{ id: CURRENCY_ID, currency: p.currency }, ...TABLES.flatMap((t) => Object.entries(p[t]).map(([key, value]) => ({ id: priceId(t, key), table: t, key, value })))];
}

/** All of an account's price records as one Prices (the old one first, the keys' over it); none: no prices yet. */
export function foldPrices(records: Iterable<PriceRecord | Prices>, fallback: Currency): Prices {
  const out = noPrices(fallback), list = [...records];
  const old = list.find((r): r is Prices => r.id === PRICES_ID);
  if (old) Object.assign(out, { currency: old.currency, floss: { ...old.floss }, beads: { ...old.beads }, fabric: { ...old.fabric } });
  for (const r of list) {
    if (r.id === PRICES_ID) continue;
    if ("currency" in r) out.currency = r.currency;
    else if ("table" in r) out[r.table][r.key] = r.value;
  }
  return out;
}

/** Which bead price a colour takes: Mill Hill's by its series (a pack), any other by its brand (Preciosa: a gram). */
export function beadPriceKey(e: { brand: string; series?: string }): string {
  return e.brand === "Mill Hill" && e.series ? `${e.brand}/${e.series}` : e.brand;
}
/** A key as said: "Mill Hill · Glass Seed", "Preciosa". */
export const keyLabel = (key: string) => key.replace("/", " · ");

/** Bead keys priced by the gram. */
export const byGram = (key: string) => key === "Preciosa";

/** The usual pre-cut piece a need is bought as: the smallest that fits (either way round); null when none does. */
export function cutFor(need: Pick<FabricNeed, "w" | "h">): string | null {
  const cut = FABRIC_CUTS.find(([w, h]) => (w >= need.w && h >= need.h) || (w >= need.h && h >= need.w));
  return cut ? `${cut[0]}x${cut[1]}` : null;
}

/** One thing to pay for: so many units at the price under a key. */
export type PriceLine =
  | { kind: "floss"; key: string; units: number }
  | { kind: "bead"; key: string; units: number }
  | { kind: "fabric"; key: string | null; units: number };

export interface Cost {
  total: number;
  /** Things without a price (a fabric bigger than every cut among them). */
  unpriced: number;
  /** The keys missing a price, by kind — to ask for them. */
  missing: { floss: string[]; beads: string[]; fabric: string[] };
}

export function costOf(lines: readonly PriceLine[], prices: Prices): Cost {
  let total = 0, unpriced = 0;
  const missing = { floss: new Set<string>(), beads: new Set<string>(), fabric: new Set<string>() };
  for (const l of lines) {
    if (!(l.units > 0)) continue;
    const table = l.kind === "floss" ? prices.floss : l.kind === "bead" ? prices.beads : prices.fabric;
    const price = l.key ? table[l.key] : undefined;
    if (price) total += price * l.units;
    else {
      unpriced++;
      if (l.key) missing[l.kind === "floss" ? "floss" : l.kind === "bead" ? "beads" : "fabric"].add(l.key);
    }
  }
  return { total: Math.round(total * 100) / 100, unpriced, missing: { floss: [...missing.floss], beads: [...missing.beads], fabric: [...missing.fabric] } };
}

/** A bead's lines: whole packs (by count), or grams (by weight, at the usual size). */
function beadLine(ref: string, brand: string, beads: number, packs?: number): PriceLine {
  const e = libraryColor(ref), key = beadPriceKey(e ?? { brand });
  if (byGram(key)) return { kind: "bead", key, units: Math.ceil(beads / PRECIOSA_SIZES[DEFAULT_PRECIOSA_SIZE]) };
  const pack = e?.pack;
  return { kind: "bead", key, units: packs ?? (pack ? Math.ceil(beads / pack) : 1) };
}

/**
 * What a shopping list costs: the colours to buy (whole skeins, packs, grams) and the pieces of fabric; `paid`: colours
 * already ordered (on their way — paid for), left out.
 */
export function toBuyLines(toBuy: ToBuy, paid: ReadonlySet<string> = new Set()): PriceLine[] {
  return [
    ...toBuy.threads.filter((x) => !paid.has(x.need.ref)).map((x): PriceLine => ({ kind: "floss", key: x.need.brand, units: x.skeins })),
    ...toBuy.beads.filter((x) => !paid.has(x.need.ref)).map((x) => beadLine(x.need.ref, x.need.brand, x.beads, x.packs)),
    ...toBuy.fabrics.filter((x) => x.need.base === "fabric" && x.need.w > 0).map((x): PriceLine => ({ kind: "fabric", key: cutFor(x.need), units: 1 })),
  ];
}

/** What's on the list by hand, in its own units. */
export function wantLines(wants: Iterable<Want>): PriceLine[] {
  const out: PriceLine[] = [];
  for (const w of wants) {
    if (w.what === "fabric") {
      out.push({ kind: "fabric", key: cutFor(w), units: 1 });
      continue;
    }
    const e = libraryColor(w.ref);
    if (w.what === "thread") out.push({ kind: "floss", key: e?.brand ?? "", units: w.unit === "skeins" ? w.n : 0 });
    else if (w.unit === "grams") out.push({ kind: "bead", key: beadPriceKey(e ?? { brand: "Preciosa" }), units: w.n });
    else out.push(beadLine(w.ref, e?.brand ?? "", w.unit === "loose" ? w.n : w.n * (e?.pack ?? 1), w.unit === "packs" ? w.n : undefined));
  }
  return out;
}

/**
 * What all of a project's materials cost, whatever is already in the stash — but what comes in its kit: whole skeins
 * and packs, its piece of fabric.
 */
export function needsLines(p: Project): PriceLine[] {
  const needs = p.needs;
  if (!needs) return [];
  const f = needs.fabric;
  return [
    ...needs.threads.filter((n) => sourceOf(p, "floss", n.ref) === "stash").map((n): PriceLine => ({ kind: "floss", key: n.brand, units: Math.ceil(n.metres / skeinMetres(n)) })),
    ...needs.beads.filter((n) => sourceOf(p, "beads", n.ref) === "stash").map((n) => beadLine(n.ref, n.brand, n.beads)),
    ...(p.sources.fabric === "stash" && f.base === "fabric" && f.w > 0 && f.h > 0 ? [{ kind: "fabric" as const, key: cutFor(f), units: 1 }] : []),
  ];
}

/** The keys lines use, by kind — the prices worth asking for. */
export function keysOf(lines: readonly PriceLine[]): { floss: string[]; beads: string[] } {
  const floss = new Set<string>(), beads = new Set<string>();
  for (const l of lines) {
    if (l.kind === "floss" && l.key) floss.add(l.key);
    if (l.kind === "bead") beads.add(l.key);
  }
  return { floss: [...floss], beads: [...beads] };
}

/** The pre-cut pieces a fabric price is set for. */
export const CUT_KEYS = FABRIC_CUTS.map(([w, h]) => `${w}x${h}`);
