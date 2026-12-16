/*
 * Fields a newer app added that this one doesn't know (B68 §7.5, invariant I6): a cleaner keeps them as they came, so
 * an older app re-saving a record — an installed PWA, a phone app not updated yet — never drops them. Known fields are
 * still checked and cleaned by each kind's own cleaner; this only passes the rest along, within bounds, so a record
 * can't be used to store junk.
 */

const NAME = /^[A-Za-z][A-Za-z0-9_]{0,39}$/;
/** At most this many unknown fields on one record. */
export const MAX_UNKNOWN = 24;
/** And at most this much of them, as JSON. */
export const MAX_UNKNOWN_BYTES = 8_000;

/** `cleaned` with the fields of `raw` that aren't `known` (nor already in `cleaned`): JSON values only, bounded. */
export function keepUnknown<T extends object>(raw: unknown, cleaned: T, known: ReadonlySet<string>): T {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return cleaned;
  let out: Record<string, unknown> | null = null, n = 0, bytes = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (known.has(k) || Object.hasOwn(cleaned, k) || !NAME.test(k) || v === undefined) continue;
    let json: string | undefined;
    try {
      json = JSON.stringify(v);
    } catch {
      continue; // a cycle or a BigInt: not a stored value
    }
    if (json === undefined) continue; // a function, a symbol
    if (++n > MAX_UNKNOWN || (bytes += k.length + json.length) > MAX_UNKNOWN_BYTES) break;
    (out ??= { ...(cleaned as Record<string, unknown>) })[k] = JSON.parse(json);
  }
  return (out as T | null) ?? cleaned;
}

/** The known fields of a kind, as a set (every field its type has, even those its cleaner drops on purpose). */
export const fields = (...names: string[]): ReadonlySet<string> => new Set(names);
