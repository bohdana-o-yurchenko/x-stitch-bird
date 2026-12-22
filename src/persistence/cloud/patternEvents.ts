/*
 * What happened to the patterns behind the pages' backs (B69 H3, M2, M9), told to this tab and the others: the lists
 * read again, the editor lets go of what's gone, and the person hears of a delete from another device.
 */

export type PatternEvent =
  /** The account's list, as this device has it, changed. */
  | { type: "list" }
  /** How many wait for the account (`patternsWaiting`) changed. */
  | { type: "waiting" }
  /** Deleted on another device: gone from here too. */
  | { type: "gone"; id: string; name: string }
  /** Deleted on another device while changed here: brought back with the changes (B69 D2). */
  | { type: "revived"; id: string; name: string }
  /** The session ended without Sign out: these (the account's) stayed in their owner's database. */
  | { type: "left"; ids: string[] };

const listeners = new Set<(e: PatternEvent) => void>();
let channel: BroadcastChannel | null = null;

function open() {
  if (channel || typeof BroadcastChannel === "undefined") return;
  channel = new BroadcastChannel("xbird-patterns");
  channel.onmessage = (m: MessageEvent<PatternEvent>) => listeners.forEach((l) => l(m.data));
}

export const patternEvents = {
  subscribe(l: (e: PatternEvent) => void): () => void {
    open();
    listeners.add(l);
    return () => listeners.delete(l);
  },
  emit(e: PatternEvent) {
    open();
    listeners.forEach((l) => l(e));
    channel?.postMessage(e);
  },
};
