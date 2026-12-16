"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { noteFor, noteId, notesByRef, type ItemNote } from "@/core/notes/notes";
import { notesStore, type NotesState } from "@/editor/notes";
import { useRole } from "../account/useRole";
import { useAccountUser } from "../account/useAccountUser";
import { useChange } from "../projects/changes";

const NONE: NotesState = { items: null, failed: false };

/** Notes on my colours and fabrics (BACKLOG 4), stitching's: read once per account; `byRef` — a thing's note by its id. */
export function useNotes(): NotesState & { byRef: ReadonlyMap<string, string> } {
  const level = useRole("stitch");
  // the person signed in — or, before the session is known or offline, the one here last time (W1)
  const account = useAccountUser();
  const user = level === "none" ? null : account;
  useEffect(() => notesStore.load(user), [user]);
  const s = useSyncExternalStore(notesStore.subscribe, notesStore.get, () => NONE);
  const here = user ? s : NONE;
  const byRef = useMemo(() => notesByRef(here.items), [here.items]);
  return { ...here, byRef };
}

/**
 * One colour's or fabric's note — the thing as a whole, in the stash or not — and saving it: shown at once, a toast with
 * Undo ("Not saved" when this device couldn't).
 */
export function useItemNote(what: ItemNote["what"], ref: string) {
  const t = useTranslations("stash");
  const run = useChange();
  const notes = useNotes();
  const id = noteId(ref);
  return {
    note: notes.byRef.get(ref) ?? "",
    ready: !!notes.items,
    save: (text: string) => void run(async () => {
      const was = notesStore.get().items?.get(id), next = noteFor(what, ref, text);
      const ok = next ? await notesStore.put(next) : await notesStore.remove(id);
      return ok ? () => (was ? notesStore.put(was) : notesStore.remove(id)) : null;
    }, () => t(text.trim() ? "noteSaved" : "noteRemoved")),
  };
}
