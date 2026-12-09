import { CURRENCY_ID, foldPrices, priceId, PRICES_ID, splitPrices, type Currency, type PriceRecord, type Prices } from "@/core/stash/prices";
import { recordStore } from "./sync/recordStore";

/*
 * Prices (BACKLOG B56) on the records engine (B68 step B, with 017): a record per key — a floss brand's skein, a bead
 * series' pack, a cut, the currency — so two devices changing two prices both keep theirs. The page sees them folded
 * into one Prices; none yet is "no prices" in the currency of the page's language.
 */

const store = recordStore<PriceRecord | Prices>("price");
let fallback: Currency = "UAH";

export interface PricesState {
  /** Null until this device has them (or signed out). */
  prices: Prices | null;
  failed: boolean;
}

let state: PricesState = { prices: null, failed: false };
let from: unknown = null;
const view = (): PricesState => {
  const s = store.get();
  if (s.items !== from || s.failed !== state.failed) {
    from = s.items;
    state = { prices: s.items ? foldPrices(s.items.values(), fallback) : null, failed: s.failed };
  }
  return state;
};

export const pricesStore = {
  subscribe: store.subscribe,
  get: view,
  reload: store.reload,
  /** `currency`: the one taken while none is set (the page's language's). */
  load(user: string | null, currency: Currency) {
    if (currency !== fallback) {
      fallback = currency;
      from = null;
    }
    store.load(user);
  },
  /** Kept here at once, synced behind: only the keys that changed. */
  async set(next: Prices): Promise<boolean> {
    const items = store.get().items;
    if (!items) return false;
    const now = foldPrices(items.values(), fallback), put: PriceRecord[] = [], remove: string[] = [];
    if (now.currency !== next.currency || !items.has(CURRENCY_ID)) put.push({ id: CURRENCY_ID, currency: next.currency });
    for (const t of ["floss", "beads", "fabric"] as const) {
      for (const [key, value] of Object.entries(next[t])) if (now[t][key] !== value) put.push({ id: priceId(t, key), table: t, key, value });
      for (const key of Object.keys(now[t])) if (next[t][key] === undefined) remove.push(priceId(t, key));
    }
    // the one record of before goes once its keys are their own: all of them, written as keys
    if (items.has(PRICES_ID)) return store.change(splitPrices(next), [...remove, PRICES_ID]);
    return !put.length && !remove.length ? true : store.change(put, remove);
  },
};
