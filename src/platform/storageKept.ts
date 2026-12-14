/*
 * Whether the browser keeps this device's copy of the account (mobile plan 1.11): `navigator.storage.persist()` asked
 * when the engine opens, when the app is installed (it may be granted then and not before), and on the first change
 * made in a tab — and the answer kept to be shown in This device. "kept": the browser won't clear it under storage
 * pressure; "mayClear": it may (a tab on a phone, mostly); "unknown": this browser can't say.
 */
export type StorageKept = "kept" | "mayClear" | "unknown";

let state: StorageKept | null = null;
const listeners = new Set<() => void>();
const set = (next: StorageKept) => {
  if (next === state) return;
  state = next;
  listeners.forEach((l) => l());
};

export const storageKept = {
  /** The last answer; null before the first one. */
  get: (): StorageKept | null => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  /** Reads the answer without asking. */
  async refresh(): Promise<void> {
    const s = typeof navigator === "undefined" ? undefined : navigator.storage;
    if (!s?.persisted) return set("unknown");
    set((await s.persisted().catch(() => false)) ? "kept" : "mayClear");
  },
  /** Asks the browser to keep it (a refusal is not an error), then reads the answer. */
  async ask(): Promise<void> {
    const s = typeof navigator === "undefined" ? undefined : navigator.storage;
    if (!s?.persist || !s.persisted) return set("unknown");
    try {
      if (!(await s.persisted())) await s.persist();
    } catch {
      // asked again later
    }
    await storageKept.refresh();
  },
};

/** The app was installed: the browser may grant now what it refused in a tab. */
if (typeof window !== "undefined") window.addEventListener("appinstalled", () => void storageKept.ask());
