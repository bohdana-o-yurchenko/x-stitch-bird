import type { ChangeDef } from "./change";
import { genericChanges } from "./generic";
import { PROJECT_CHANGES } from "./projects";
import { STASH_CHANGES } from "./stash";
import { TIPS_CHANGES } from "./tips";
import { ITEM_KINDS, type ItemKindId } from "../items/items";

/*
 * Every named change, by name (B68 §7.3): an outbox entry keeps the name and the arguments, and is redone through
 * here — on this device after a reload, on the server's copy after a 409. A kind moves to the records engine with its
 * changes listed here.
 */
export const CHANGES: Readonly<Record<string, ChangeDef<{ id: string }, never[]>>> = {
  // put, remove and patch for every kind; a kind's own changes over them (the stash's put keeps an empty entry out)
  ...Object.assign({}, ...(Object.keys(ITEM_KINDS) as ItemKindId[]).map((k) => genericChanges(k))),
  ...(STASH_CHANGES as unknown as Record<string, ChangeDef<{ id: string }, never[]>>),
  ...(PROJECT_CHANGES as unknown as Record<string, ChangeDef<{ id: string }, never[]>>),
  ...(TIPS_CHANGES as unknown as Record<string, ChangeDef<{ id: string }, never[]>>),
};

export type ChangeName = keyof typeof STASH_CHANGES | keyof typeof PROJECT_CHANGES;
export const changeOf = (name: string): ChangeDef<{ id: string }, unknown[]> | null => (CHANGES[name] as ChangeDef<{ id: string }, unknown[]> | undefined) ?? null;
