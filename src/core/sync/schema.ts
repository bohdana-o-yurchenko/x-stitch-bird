/*
 * The shape of the records, as one number for every kind (B68 §7.5, B69 M10). Raise it only when older apps would read
 * the data wrongly (a field renamed, removed, or its meaning or units changed): an app that meets a newer number stops
 * all sync until it's updated. An optional field never raises it — every cleaner keeps what it doesn't know
 * (`core/items/unknown.ts`). Stamped as `v` on every item written, and sent as `x-schema` with every request. The server refuses a write from an app
 * whose schema is older than the stored item's `v` (`update_app`); a device that pulls an item with a newer `v` than
 * it knows doesn't save over it and asks for a reload.
 */
export const SCHEMA = 1;

/** A push carries at most this many waiting changes of one item; the rest go in the next. */
export const MAX_PUSH_CHANGES = 25;
/** The server keeps this many change ids per item (two pushes' worth): a resend is known by them (§13.1 A6). */
export const RECENT_CHANGES = 50;

/** The headers every sync request carries (§7.8, §13.3). */
export const H = {
  clientId: "x-client-id",
  schema: "x-schema",
  appVersion: "x-app-version",
  baseRev: "x-base-rev",
  changeId: "x-change-id",
  /** Every change a push carries (its waiting entries for the item), the last one being `x-change-id`. */
  changeIds: "x-change-ids",
  deviceLabel: "x-device-label",
  pending: "x-pending",
} as const;
