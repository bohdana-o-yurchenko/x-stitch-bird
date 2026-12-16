import type { Want } from "@/core/stash/wants";
import { recordStore, type RecordState } from "./sync/recordStore";

/*
 * The shopping list by hand (BACKLOG B61), on the records engine (B68 step B): kept on this device at once, synced
 * behind. As the stash's store, smaller.
 */

export type WantsState = RecordState<Want>;
export const wantsStore = recordStore<Want>("want");
