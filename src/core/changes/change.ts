import type { ItemKindId } from "../items/items";

/*
 * Named changes (B68 §7.3): every user action on a record is a pure function of one item — the same on every device,
 * kept in the outbox by name and arguments, and redone on the server's copy when the item changed elsewhere (409).
 * Each declares the fields it writes and how:
 * - relative: combines with anything (a skein taken, an order added) — redone on a newer copy, both count;
 * - set: the last one wins (a note, a price) — redone, ours wins, and the person is told when the other device had
 *   changed the same field (§7.7, B2);
 * - derived: a field set along with the others (the time an order was placed): the last one wins, and it is never told
 *   — two devices ordering the same colour is not a clash (mobile 1.7).
 * The server never runs them: it only checks revs and cleans items.
 */

export type How = "relative" | "set" | "derived";

/** What a change makes of an item: the item (null: removed), "nothing" when it doesn't apply, and whether a rule clamped it. */
export type Outcome<T> = { item: T | null; clamped?: boolean } | "nothing";

export interface ChangeDef<T extends { id: string }, A extends unknown[] = unknown[]> {
  kind: ItemKindId;
  /** The fields it writes, and how. "*": every field (a whole new item, a removal). */
  writes: Readonly<Record<string, How>>;
  /** For a change whose fields depend on its arguments (a patch): the ones it sets. */
  fieldsOf?: (...args: A) => string[];
  /** The change on an item (null: there's none — never made, or deleted). Pure: the input is never changed. */
  run(item: T | null, ...args: A): Outcome<T>;
}

export const change = <T extends { id: string }, A extends unknown[]>(def: ChangeDef<T, A>) => def;

/** Whether a change can only have combined with whatever another device did (every field it writes is relative). */
export const onlyRelative = (def: Pick<ChangeDef<{ id: string }>, "writes">) => Object.values(def.writes).every((h) => h === "relative");

/** The fields a change sets (last one wins): those to compare with the other device's (§7.7). */
export const setFields = (def: Pick<ChangeDef<{ id: string }>, "writes">) => Object.entries(def.writes).filter(([, h]) => h === "set").map(([f]) => f);
