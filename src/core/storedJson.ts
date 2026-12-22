// What's kept as JSON in this browser (a panel's choices, a dialog's settings), read and written in one place.
import { local, type KeyName } from "./storageKey";

/** A stored value made safe by `clean`; a missing, broken or unreachable one is `clean(null)`. */
export function readStored<T>(key: KeyName, clean: (v: unknown) => T): T {
  try {
    const raw = local.get(key);
    return clean(raw ? (JSON.parse(raw) as unknown) : null);
  } catch {
    return clean(null);
  }
}

/** Kept; never throws: in a private window or a full storage it just isn't remembered. */
export function writeStored(key: KeyName, v: unknown): void {
  try {
    local.set(key, JSON.stringify(v));
  } catch {
    // not remembered
  }
}
