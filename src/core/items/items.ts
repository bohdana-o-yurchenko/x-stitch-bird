import type { RoleId } from "../access/access";
import type { Writing } from "../text/limits";
import { cleanOwnFabric } from "../fabrics/own";
import { cleanProgress } from "../projects/progress";
import { cleanProject } from "../projects/projects";
import { cleanStashItem } from "../stash/stash";
import { cleanWant } from "../stash/wants";
import { cleanNote } from "../notes/notes";
import { cleanPriceRecord } from "../stash/prices";
import { cleanCheck, cleanOwnColour, cleanOwnPreset, cleanOwnSpecial, cleanTips } from "./moved";

/*
 * A signed-in user's own things kept as small documents in one store, a list per kind (SPEC §15.69–15.71). A kind is
 * one line here: how a document is cleaned (anything that isn't one is refused), how many an account keeps, and the
 * role that gates it (none: any signed-in user — SPEC §15.79). The server stores them (`user_items`), the browser lists them.
 */

export interface ItemKind<T extends { id: string } = { id: string }> {
  /** `write`: a new write (texts cut to their limits, B68 §12) over the stored record; none: reading what's stored. */
  clean: (v: unknown, write?: Writing) => T | null;
  max: number;
  role: RoleId | null;
  /** The thing it belongs to (a project's progress: the project's id). */
  parentOf?: (item: T) => string;
  /** Kinds whose rows belong to this one's: removed with it. */
  children?: readonly string[];
}

const kind = <T extends { id: string }>(k: ItemKind<T>) => k;

export const ITEM_KINDS = {
  /** One's own fabrics (SPEC §15.69). */
  fabric: kind({ clean: cleanOwnFabric, max: 300, role: null }),
  /** My stash: floss, beads, fabric pieces one has (SPEC §15.70). */
  stash: kind({ clean: cleanStashItem, max: 5000, role: "stitch" }),
  /** The shopping list by hand: colours and fabric one means to buy (BACKLOG B61). */
  want: kind({ clean: cleanWant, max: 2000, role: "stitch" }),
  /** A note on a floss or bead colour or a fabric, as a whole — in the stash or not (BACKLOG 4). */
  note: kind({ clean: cleanNote, max: 5000, role: "stitch" }),
  /** What one usually pays (BACKLOG B56): a record per key — a brand's skein, a series' pack, a cut, the currency (B68 017). */
  price: kind({ clean: cleanPriceRecord, max: 2000, role: "stitch" }),
  /** Projects: a pattern being stitched, its materials and status (SPEC §15.71). */
  project: kind({ clean: cleanProject, max: 300, role: "stitch", children: ["progress"] }),
  /** A project's progress, one row per day (SPEC §15.74). */
  progress: kind({ clean: cleanProgress, max: 100_000, role: "stitch", parentOf: (e) => e.project }),
  // ——— moved from tables of their own (B68 016) ———
  /** One's own floss (SPEC §15.28). */
  floss: kind({ clean: cleanOwnColour("thread"), max: 5000, role: null }),
  /** One's own beads. */
  bead: kind({ clean: cleanOwnColour("bead"), max: 5000, role: null }),
  /** One's own special stitches (SPEC §15.62). */
  special: kind({ clean: cleanOwnSpecial, max: 200, role: null }),
  /** One's own presets for a new pattern (SPEC §15.64). */
  preset: kind({ clean: cleanOwnPreset, max: 30, role: null }),
  /** Checks of reader apps (SPEC §15.51). */
  check: kind({ clean: cleanCheck, max: 30, role: null }),
  /** The tip of the day's state (SPEC §15.60): one record. */
  tips: kind({ clean: cleanTips, max: 1, role: null }),
} as const;

export type ItemKindId = keyof typeof ITEM_KINDS;
export type ItemOf<K extends ItemKindId> = NonNullable<ReturnType<(typeof ITEM_KINDS)[K]["clean"]>>;
export const isItemKind = (v: unknown): v is ItemKindId => typeof v === "string" && Object.hasOwn(ITEM_KINDS, v);
export const itemKind = (k: ItemKindId): ItemKind => ITEM_KINDS[k] as unknown as ItemKind;

/** Ids of one's own things: letters, digits and `:-_/.+@~` — short. */
export const isItemId = (v: unknown): v is string => typeof v === "string" && /^[\w:./+@~-]{1,160}$/.test(v);

/** Many changes at once (a finished project takes from several stash items). */
export interface ItemChanges<T = unknown> {
  put: T[];
  remove: string[];
}
export const MAX_CHANGES = 500;
