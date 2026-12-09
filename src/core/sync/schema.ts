/*
 * The shape of the records, as one number for every kind (B68 §7.5): raised whenever any kind's shape changes, stamped
 * as `v` on every item written, and sent as `x-schema` with every request. The server refuses a write from an app
 * whose schema is older than the stored item's `v` (`update_app`); a device that pulls an item with a newer `v` than
 * it knows doesn't save over it and asks for a reload.
 */
export const SCHEMA = 1;

/** The headers every sync request carries (§7.8, §13.3). */
export const H = {
  clientId: "x-client-id",
  schema: "x-schema",
  appVersion: "x-app-version",
  baseRev: "x-base-rev",
  changeId: "x-change-id",
  deviceLabel: "x-device-label",
  pending: "x-pending",
} as const;
