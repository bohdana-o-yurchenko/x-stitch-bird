import type { ColorEntry } from "../color/colorEntry";
import {
  addHave, addOrdered, cancelOrder, canTake, emptyBead, emptyThread, isEmpty, receive, step, stashId, type BeadStash, type PreciosaSize, type StashItem, type StashStep,
  type ThreadStash,
} from "../stash/stash";
import { change } from "./change";

/*
 * The stash's changes (B68 §7.3, stash first): one entry per floss colour, bead colour (and Preciosa size), fabric
 * piece. Amounts are relative — two devices each taking a skein offline take two —, a note is set. An entry with
 * nothing left (and nothing on its way) is removed.
 */

type Of = Partial<Pick<ColorEntry, "brand" | "pack">>;
/** What an entry is of, to start one where there's none. */
export interface StashOf {
  what: "thread" | "bead";
  ref: string;
  size?: PreciosaSize;
}

const fresh = (o: StashOf): ThreadStash | BeadStash => (o.what === "thread" ? emptyThread(o.ref) : emptyBead(o.ref, o.size));
const kept = <T extends StashItem>(item: T): { item: T | null } => ({ item: isEmpty(item) ? null : item });
const colour = (item: StashItem | null, o: StashOf): ThreadStash | BeadStash | null => {
  if (!item) return fresh(o);
  return item.what === "fabric" ? null : item;
};
const AMOUNTS = { skeins: "relative", metres: "relative", packs: "relative", loose: "relative", scraps: "relative", grams: "relative" } as const;

/** + / − one step (a skein, a metre, a pack…); amounts never go below 0 — taking more than there is is clamped. */
export const stashStep = change({
  kind: "stash",
  writes: AMOUNTS,
  run(item: StashItem | null, of: StashOf, s: StashStep, n: number, e?: Of) {
    const from = colour(item, of);
    if (!from) return "nothing";
    // a take with nothing there to take it from (two devices used the last skein): the rule — never below 0 — keeps it
    // at 0, and the person hears of it (B5)
    if (n < 0 && !canTake(from, s, e)) return { item: item && isEmpty(from) ? null : item, clamped: true };
    return kept(step(from, s, n, e));
  },
});

/** More of it there (bought, or came), in the units shops sell. */
export const stashAdd = change({
  kind: "stash",
  writes: AMOUNTS,
  run(item: StashItem | null, of: StashOf, more: Record<string, number>) {
    const from = colour(item, of);
    return from ? kept(addHave(from, more as never)) : "nothing";
  },
});

/** More on its way (ordered) — `at`: when (made once with the change, so redoing it gives the same). */
export const stashOrder = change({
  kind: "stash",
  writes: { ordered: "relative", orderedAt: "derived" },
  run(item: StashItem | null, of: StashOf, more: Record<string, number>, at: number) {
    const from = colour(item, of);
    return from ? kept(addOrdered(from, more as never, at)) : "nothing";
  },
});

/** What was on its way came: into the stash. */
export const stashReceive = change({
  kind: "stash",
  writes: { ...AMOUNTS, ordered: "relative", orderedAt: "derived" },
  run(item: StashItem | null) {
    if (!item || item.what === "fabric" || !item.ordered) return "nothing";
    return kept(receive(item));
  },
});

/** The order was cancelled: nothing on its way any more. */
export const stashCancelOrder = change({
  kind: "stash",
  writes: { ordered: "set", orderedAt: "derived" },
  run(item: StashItem | null) {
    if (!item || item.what === "fabric" || !item.ordered) return "nothing";
    return kept(cancelOrder(item));
  },
});

/** Its note (empty: none). */
export const stashNote = change({
  kind: "stash",
  writes: { note: "set" },
  run(item: StashItem | null, note: string) {
    if (!item) return "nothing";
    const next = { ...item };
    if (note.trim()) next.note = note.trim();
    else delete next.note;
    return { item: next };
  },
});

/** An entry as typed in whole (an amount field, a fabric piece's size, a new piece): every field set. */
export const stashPut = change({
  kind: "stash",
  writes: { "*": "set" },
  run(_item: StashItem | null, next: StashItem) {
    return kept(next);
  },
});

/** The entry goes (a piece used up, "remove all"). */
export const stashRemove = change({
  kind: "stash",
  writes: { "*": "set" },
  run(item: StashItem | null) {
    return item ? { item: null } : "nothing";
  },
});

export const STASH_CHANGES = {
  "stash.step": stashStep,
  "stash.add": stashAdd,
  "stash.order": stashOrder,
  "stash.receive": stashReceive,
  "stash.cancelOrder": stashCancelOrder,
  "stash.note": stashNote,
  "stash.put": stashPut,
  "stash.remove": stashRemove,
} as const;

/** The id a colour's entry has (one per colour and size). */
export const stashIdOf = (o: StashOf) => stashId(o.ref, o.size);
