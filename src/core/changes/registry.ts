import type { ChangeDef } from "./change";
import { STASH_CHANGES } from "./stash";

/*
 * Every named change, by name (B68 §7.3): an outbox entry keeps the name and the arguments, and is redone through
 * here — on this device after a reload, on the server's copy after a 409. A kind moves to the records engine with its
 * changes listed here.
 */
export const CHANGES: Readonly<Record<string, ChangeDef<{ id: string }, never[]>>> = {
  ...(STASH_CHANGES as unknown as Record<string, ChangeDef<{ id: string }, never[]>>),
};

export type ChangeName = keyof typeof STASH_CHANGES;
export const changeOf = (name: string): ChangeDef<{ id: string }, unknown[]> | null => (CHANGES[name] as ChangeDef<{ id: string }, unknown[]> | undefined) ?? null;
