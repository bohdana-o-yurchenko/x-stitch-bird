import type { FeatureId } from "../access/access";
import { cleanOwnFabric } from "../fabrics/own";

/*
 * A signed-in user's own things kept as small documents in one store, a list per kind (SPEC §15.69–15.71). A kind is
 * one line here: how a document is cleaned (anything that isn't one is refused), how many an account keeps, and the
 * feature that gates it (none: any signed-in user). The server stores them (`user_items`), the browser lists them.
 */

export interface ItemKind<T extends { id: string } = { id: string }> {
  clean: (v: unknown) => T | null;
  max: number;
  feature: FeatureId | null;
}

const kind = <T extends { id: string }>(k: ItemKind<T>) => k;

export const ITEM_KINDS = {
  /** One's own fabrics (SPEC §15.69). */
  fabric: kind({ clean: cleanOwnFabric, max: 300, feature: null }),
} as const;

export type ItemKindId = keyof typeof ITEM_KINDS;
export type ItemOf<K extends ItemKindId> = NonNullable<ReturnType<(typeof ITEM_KINDS)[K]["clean"]>>;
export const isItemKind = (v: unknown): v is ItemKindId => typeof v === "string" && Object.hasOwn(ITEM_KINDS, v);
export const itemKind = (k: ItemKindId): ItemKind => ITEM_KINDS[k] as ItemKind;

/** Ids of one's own things: letters, digits and `:-_/.` — short. */
export const isItemId = (v: unknown): v is string => typeof v === "string" && /^[\w:./-]{1,80}$/.test(v);

/** Many changes at once (a finished project takes from several stash items). */
export interface ItemChanges<T = unknown> {
  put: T[];
  remove: string[];
}
export const MAX_CHANGES = 500;
