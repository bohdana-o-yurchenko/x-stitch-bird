/*
 * A project's prices (BACKLOG B56, per project since 2026-12-15): what its things cost — in its own currency, set only
 * for what it uses. A library brand's skein and a bead series' pack once; each own colour, each checklist thing on
 * its own; one price for its fabric (or blank). Kept in the project, so they sync and merge with it.
 */

export const CURRENCIES = ["UAH", "EUR", "USD", "GBP", "PLN"] as const;
export type Currency = (typeof CURRENCIES)[number];

export interface ProjectPrices {
  currency: Currency;
  /** A skein, by library floss brand ("DMC"). */
  floss?: Record<string, number>;
  /** A pack, by Mill Hill's series ("Mill Hill/Glass Seed Beads"); a gram, by weight brand ("Preciosa"). */
  beads?: Record<string, number>;
  /** One's own colour (`custom:…`): a skein or a pack of it. */
  own?: Record<string, number>;
  /** Its piece of fabric, or its blank. */
  fabric?: number;
  /** A checklist thing, by its id. */
  items?: Record<string, number>;
}

export const PRICE_TABLES = ["floss", "beads", "own", "items"] as const;
export type PriceTable = (typeof PRICE_TABLES)[number];

const MAX_PRICE = 1_000_000;
const MAX_KEYS = 500;
const KEY = /^[^\n]{1,160}$/;

/** A price as kept: over 0, under a million, to the cent; anything else none. */
export function cleanPrice(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) && v > 0 && v <= MAX_PRICE ? Math.round(v * 100) / 100 : null;
}

/** A project's prices as stored, cleaned: prices that aren't one are left out; no currency: none at all. */
export function cleanProjectPrices(v: unknown): ProjectPrices | null {
  const x = v as Record<string, unknown> | null;
  if (!x || typeof x !== "object" || !(CURRENCIES as readonly unknown[]).includes(x.currency)) return null;
  const out: ProjectPrices = { currency: x.currency as Currency };
  for (const t of PRICE_TABLES) {
    const m = x[t];
    if (!m || typeof m !== "object" || Array.isArray(m)) continue;
    const kept = Object.entries(m as Record<string, unknown>).slice(0, MAX_KEYS).flatMap(([k, p]) => {
      const n = KEY.test(k) ? cleanPrice(p) : null;
      return n === null ? [] : [[k, n] as const];
    });
    if (kept.length) out[t] = Object.fromEntries(kept);
  }
  const fabric = cleanPrice(x.fabric);
  if (fabric !== null) out.fabric = fabric;
  return out;
}
