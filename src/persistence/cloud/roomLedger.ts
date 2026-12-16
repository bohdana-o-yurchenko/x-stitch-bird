import { patternBooks } from "../local/patternDb";

/*
 * Pictures on their way to the account (quick wins QW5): added on this device — perhaps offline — and not yet in the
 * account's last reading of its space. The room counts them, so the limit holds offline too. One entry per picture
 * (its id is its content: the same photo twice is once). Kept with the account's own data on this device.
 */

export interface LedgerEntry {
  id: string;
  size: number;
  /** When it was added here. */
  at: number;
  /** When the account confirmed it arrived; a reading taken after that has it. */
  uploaded?: number;
}

const read = (): LedgerEntry[] => patternBooks.get<LedgerEntry[]>("roomLedger") ?? [];
const listeners = new Set<() => void>();
const write = (next: LedgerEntry[]) => {
  patternBooks.set("roomLedger", next.length ? next : undefined);
  listeners.forEach((l) => l());
};

export const roomLedger = {
  entries: read,
  /** A picture added here, counted until a reading of the account has it. */
  add(id: string, size: number, at = Date.now()) {
    const all = read();
    if (all.some((e) => e.id === id)) return;
    write([...all, { id, size, at }]);
  },
  /** The account confirmed it has the picture. */
  uploaded(id: string, at = Date.now()) {
    const all = read();
    if (!all.some((e) => e.id === id && !e.uploaded)) return;
    write(all.map((e) => (e.id === id ? { ...e, uploaded: at } : e)));
  },
  /** A reading of the account taken at `at`: what had arrived before it is in it now. `gone`: no longer on this device. */
  settle(at: number, gone: (id: string) => boolean = () => false) {
    const all = read(), next = all.filter((e) => !(e.uploaded && e.uploaded <= at) && !(!e.uploaded && gone(e.id)));
    if (next.length !== all.length) write(next);
  },
  /** Bytes still on their way (not in the reading taken at `readAt`). */
  pending(readAt: number): number {
    return read().filter((e) => !(e.uploaded && e.uploaded <= readAt)).reduce((n, e) => n + e.size, 0);
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};
