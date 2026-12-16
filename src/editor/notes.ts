import type { ItemNote } from "@/core/notes/notes";
import { recordStore, type RecordState } from "./sync/recordStore";

/*
 * Notes on my things (BACKLOG 4), on the records engine: kept on this device at once, synced behind; the last one
 * written wins. As the shopping list's store.
 */

export type NotesState = RecordState<ItemNote>;
export const notesStore = recordStore<ItemNote>("note");
