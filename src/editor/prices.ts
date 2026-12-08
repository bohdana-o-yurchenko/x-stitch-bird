import { noPrices, type Currency, type Prices } from "@/core/stash/prices";
import { account, accountItems } from "@/persistence";

/*
 * Prices (BACKLOG B56) in this page: the account's one record, read once per account — none yet is "no prices" in the
 * currency of the page's language. A change is shown at once and saved behind; not saved, it goes back.
 */

const api = accountItems("price");

export interface PricesState {
  /** Null while it's read (or signed out). */
  prices: Prices | null;
  failed: boolean;
}

let state: PricesState = { prices: null, failed: false };
let user: string | null = null;
let fallback: Currency = "UAH";
const listeners = new Set<() => void>();
const emit = (next: Partial<PricesState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

let saving: Promise<unknown> = Promise.resolve();

export const pricesStore = {
  subscribe(l: () => void): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: (): PricesState => state,
  /** Reads again after it couldn't be read (Try again). */
  reload() {
    if (!state.failed || !user) return;
    const who = user;
    user = null;
    pricesStore.load(who, fallback);
  },
  /** `currency`: the one taken while none is set (the page's language's). */
  load(next: string | null, currency: Currency) {
    fallback = currency;
    if (next === user) return;
    user = next;
    emit({ prices: null, failed: false });
    if (!next) return;
    account.signedIn = true;
    void api.list().then((list) => {
      if (user !== next) return;
      emit(list ? { prices: list[0] ?? noPrices(fallback) } : { failed: true });
    });
  },
  /** Shown at once, saved behind; false (and back as it was) when it isn't saved. */
  async set(prices: Prices): Promise<boolean> {
    const before = state.prices;
    emit({ prices });
    const done = saving.then(() => api.save(prices));
    saving = done.catch(() => {});
    if (await done) return true;
    if (state.prices === prices) emit({ prices: before });
    return false;
  },
};
