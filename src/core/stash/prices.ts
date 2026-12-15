import { libraryColor } from "../catalog/catalog";
import { skeinMetres } from "../calculator/skeins";
import type { ToBuy } from "../projects/plan";
import { sourceOf, type Project } from "../projects/projects";
import { CURRENCIES, type Currency, type PriceTable, type ProjectPrices } from "../projects/projectPrices";
import { DEFAULT_PRECIOSA_SIZE, PRECIOSA_SIZES } from "./stash";
import { fields, keepUnknown } from "../items/unknown";

export { CURRENCIES, type Currency };

/*
 * Prices (BACKLOG B56): what a project's things cost, set in the project (`Project.prices`) — never per library colour.
 * Floss by its brand, a skein; beads by Mill Hill's series, a pack (Preciosa: a gram); one's own colours and the
 * checklist each on its own; the fabric (or blank) one price. A total says how many things had no price, rather than
 * being quietly short. Pure: the projects store keeps them, the page shows them.
 */

const MAX_PRICE = 1_000_000;
const KEY = /^[^\n]{1,120}$/;

// ——— retired: the account's prices before they moved into projects (2026-12-15). Still a kind the server keeps, so
// old records sync and clean as they did; nothing reads them any more. ———

/** A price as its own record: `price:<floss|beads|fabric>:<key>`, or the currency, `price:currency`. */
export type PriceRecord = { id: "price:currency"; currency: Currency } | { id: string; table: "floss" | "beads" | "fabric"; key: string; value: number };
const TABLES = ["floss", "beads", "fabric"] as const;
export const priceId = (table: (typeof TABLES)[number], key: string) => `price:${table}:${key}`;
export const CURRENCY_ID = "price:currency";

/** A price record as stored, cleaned: one key's or the currency's; null when it isn't one. Fields of a newer app are kept. */
export function cleanPriceRecord(v: unknown): PriceRecord | null {
  const x = v as Record<string, unknown> | null;
  if (!x || typeof x !== "object") return null;
  if (x.id === CURRENCY_ID) return (CURRENCIES as readonly unknown[]).includes(x.currency) ? keepUnknown<PriceRecord>(x, { id: CURRENCY_ID, currency: x.currency as Currency }, fields("id", "currency")) : null;
  const t = x.table as (typeof TABLES)[number];
  if (!TABLES.includes(t) || typeof x.key !== "string" || !KEY.test(x.key) || x.id !== priceId(t, x.key)) return null;
  const value = x.value;
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0 || value > MAX_PRICE) return null;
  return keepUnknown<PriceRecord>(x, { id: x.id, table: t, key: x.key, value: Math.round(value * 100) / 100 }, fields("id", "table", "key", "value"));
}

/** Which bead price a colour takes: Mill Hill's by its series (a pack), any other by its brand (Preciosa: a gram). */
export function beadPriceKey(e: { brand: string; series?: string }): string {
  return e.brand === "Mill Hill" && e.series ? `${e.brand}/${e.series}` : e.brand;
}
/** A key as said: "Mill Hill · Glass Seed", "Preciosa". */
export const keyLabel = (key: string) => key.replace("/", " · ");

/** Bead keys priced by the gram. */
export const byGram = (key: string) => key === "Preciosa";

/** One's own colour: priced on its own. */
export const isOwnColour = (ref: string) => ref.startsWith("custom:");

/** What a price is for: a skein, a pack, a gram; none: the thing itself (a piece of fabric, a checklist thing). */
export type PricePer = "skein" | "pack" | "gram";

/**
 * One thing to pay for: so many units at the price under a key of a table (the fabric: one price, no key); `label`:
 * how it is named where its price is set (an own colour: brand and number; a checklist thing: its text).
 */
export type PriceLine = { table: PriceTable | "fabric"; key: string; units: number; label: string; per?: PricePer };

/** A line's price in a project's prices; none: undefined. */
export function priceOf(prices: ProjectPrices | undefined, l: Pick<PriceLine, "table" | "key">): number | undefined {
  return l.table === "fabric" ? prices?.fabric : prices?.[l.table]?.[l.key];
}

export interface Cost {
  total: number;
  /** Things without a price. */
  unpriced: number;
}

export function costOf(lines: readonly PriceLine[], prices: ProjectPrices | undefined): Cost {
  let total = 0, unpriced = 0;
  for (const l of lines) {
    if (!(l.units > 0)) continue;
    const price = priceOf(prices, l);
    if (price) total += price * l.units;
    else unpriced++;
  }
  return { total: Math.round(total * 100) / 100, unpriced };
}

const colour = (n: { brand: string; code: string }) => `${n.brand} ${n.code}`;
const threadLine = (n: { ref: string; brand: string; code: string }, units: number): PriceLine =>
  isOwnColour(n.ref) ? { table: "own", key: n.ref, units, label: colour(n), per: "skein" } : { table: "floss", key: n.brand, units, label: n.brand, per: "skein" };

/** A bead's lines: whole packs (by count), or grams (by weight, at the usual size); one's own: packs, by colour. */
function beadLine(n: { ref: string; brand: string; code: string; pack?: number }, beads: number, packs?: number): PriceLine {
  const e = libraryColor(n.ref), pack = e?.pack ?? n.pack;
  const units = packs ?? (pack ? Math.ceil(beads / pack) : 1);
  if (isOwnColour(n.ref)) return { table: "own", key: n.ref, units, label: colour(n), per: "pack" };
  const key = beadPriceKey(e ?? { brand: n.brand }), label = keyLabel(key);
  return byGram(key) ? { table: "beads", key, units: Math.ceil(beads / PRECIOSA_SIZES[DEFAULT_PRECIOSA_SIZE]), label, per: "gram" } : { table: "beads", key, units, label, per: "pack" };
}

const FABRIC: PriceLine = { table: "fabric", key: "", units: 1, label: "" };

/**
 * What a project's shopping list costs: the colours to buy (whole skeins, packs, grams), its piece of fabric or its
 * blank, the checklist things to get. `paid`: colours already ordered (on their way — paid for), left out; ordered
 * extras too.
 */
export function toBuyLines(toBuy: ToBuy, paid: ReadonlySet<string> = new Set()): PriceLine[] {
  return [
    ...toBuy.threads.filter((x) => !paid.has(x.need.ref)).map((x) => threadLine(x.need, x.skeins)),
    ...toBuy.beads.filter((x) => !paid.has(x.need.ref)).map((x) => beadLine(x.need, x.beads, x.packs)),
    ...toBuy.fabrics.filter((x) => x.need.w > 0).map(() => FABRIC),
    ...toBuy.extras.filter((x) => x.extra.state === "get").map(({ extra }): PriceLine => (extra.kind === "base" ? FABRIC : { table: "items", key: extra.id, units: 1, label: extra.text })),
  ];
}

/**
 * What all of a project's things cost, whatever is already in the stash — but what comes in its kit: whole skeins and
 * packs, its piece of fabric (or its blank), every checklist thing.
 */
export function needsLines(p: Project): PriceLine[] {
  const needs = p.needs, f = needs?.fabric, pf = p.fabric;
  const fabric = (pf.from === "stash" && f && f.w > 0 && f.h > 0) || (pf.from === "own" && !!pf.base);
  return [
    ...(needs?.threads ?? []).filter((n) => sourceOf(p, "floss", n.ref) === "stash").map((n) => threadLine(n, Math.ceil(n.metres / skeinMetres(n)))),
    ...(needs?.beads ?? []).filter((n) => sourceOf(p, "beads", n.ref) === "stash").map((n) => beadLine(n, n.beads)),
    ...(fabric ? [FABRIC] : []),
    ...(p.checklist ?? []).map((i): PriceLine => ({ table: "items", key: i.id, units: 1, label: i.text })),
  ];
}

/** The prices worth asking for: one line per table and key the lines use, by table, as first met. */
export function keysOf(lines: readonly PriceLine[]): Record<PriceTable | "fabric", PriceLine[]> {
  const out: Record<PriceTable | "fabric", Map<string, PriceLine>> = { floss: new Map(), beads: new Map(), own: new Map(), items: new Map(), fabric: new Map() };
  for (const l of lines) if (!out[l.table].has(l.key)) out[l.table].set(l.key, l);
  return { floss: [...out.floss.values()], beads: [...out.beads.values()], own: [...out.own.values()], items: [...out.items.values()], fabric: [...out.fabric.values()] };
}
