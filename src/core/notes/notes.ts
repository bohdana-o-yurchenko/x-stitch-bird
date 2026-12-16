import { fields, keepUnknown } from "../items/unknown";
import { NOTE, storedText, type Writing } from "../text/limits";

/*
 * A note on a thing of mine (BACKLOG 4): one per floss colour, bead colour or fabric — the colour or the fabric as a
 * whole, whether any of it is in the stash or not. Kept apart from the stash (its own kind), so the stash's sums never
 * see it and every kind of thing has its note the same way.
 */

export interface ItemNote {
  id: string;
  what: "thread" | "bead" | "fabric";
  /** The colour's or the fabric's id. */
  ref: string;
  text: string;
}

const REF = /^[\w:./+@-]{1,120}$/;
const ID = /^note:[\w:./+@-]{1,120}$/;

/** One note per thing. */
export const noteId = (ref: string) => `note:${ref}`;

const WHAT = ["thread", "bead", "fabric"] as const;
const NOTE_FIELDS = fields("id", "what", "ref", "text");

/** A note as stored, cleaned; null when it isn't one (an empty text isn't: no note). Fields of a newer app are kept. */
export function cleanNote(v: unknown, write?: Writing): ItemNote | null {
  const x = v as Record<string, unknown> | null;
  if (!x || typeof x !== "object" || typeof x.id !== "string" || !ID.test(x.id) || typeof x.ref !== "string" || !REF.test(x.ref)) return null;
  const what = WHAT.find((w) => w === x.what);
  if (!what) return null;
  if (typeof x.text !== "string" || !x.text.trim()) return null;
  return keepUnknown(v, { id: x.id, what, ref: x.ref, text: storedText(x.text, NOTE, write, "text") }, NOTE_FIELDS);
}

/** The note to keep for a thing: null when the text is empty (the note goes). */
export function noteFor(what: ItemNote["what"], ref: string, text: string): ItemNote | null {
  const t = text.trim();
  return t ? { id: noteId(ref), what, ref, text: t.slice(0, NOTE) } : null;
}

/** The notes by the thing they're on. */
export function notesByRef(notes: ReadonlyMap<string, ItemNote> | null): ReadonlyMap<string, string> {
  return new Map([...(notes?.values() ?? [])].map((n) => [n.ref, n.text]));
}
