/*
 * What the main pages read from the account, kept for this page's life (one tab, until reload or sign-out): going
 * from Floss to Beads to Fabrics shows it at once — and asks again quietly, so a change made elsewhere still comes.
 */

const values = new Map<string, unknown>();
const asking = new Map<string, Promise<unknown>>();

/** What was read last under `key` (undefined: never yet). */
export const peek = <T>(key: string): T | undefined => values.get(key) as T | undefined;

/** Reads (again) under `key`: one read at a time; a null answer (unreachable) keeps the last good one. */
export function fetchCached<T>(key: string, read: () => Promise<T | null>): Promise<T | null> {
  const now = asking.get(key) as Promise<T | null> | undefined;
  if (now) return now;
  const p = read().then((v) => {
    asking.delete(key);
    if (v !== null) values.set(key, v);
    return v ?? (values.get(key) as T | undefined) ?? null;
  }, () => {
    asking.delete(key);
    return (values.get(key) as T | undefined) ?? null;
  });
  asking.set(key, p);
  return p;
}

/** Changes what's kept under `key` (a colour saved or removed here), if anything is. */
export function updateCached<T>(key: string, change: (v: T) => T) {
  if (values.has(key)) values.set(key, change(values.get(key) as T));
}

/** What's kept under `key` is out of date: read again next time. */
export const forgetCachedKey = (key: string) => void values.delete(key);

/** Signed out (or another account): nothing of the last one is kept. */
export function forgetCached() {
  values.clear();
  asking.clear();
}
