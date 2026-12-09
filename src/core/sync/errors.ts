/*
 * What a refused request says (B68 §13.3): a code, not only a status, so the device sorts it without guessing.
 * - invalid: the item isn't one (a bug: the device made something `clean` refuses) — C1
 * - too_large / too_many: over a size or a kind's cap — C2
 * - account_full: the pictures' room — C3
 * - forbidden: the kind needs a role this account hasn't — C4
 * - gone: not on the server for good — C5
 * - update_app: this app is older than the item (or the server) — D2
 * - session: signed out — D1
 * - conflict: changed since the base rev (the answer holds the server's copy) — B
 */
export const SYNC_ERRORS = ["invalid", "too_large", "too_many", "account_full", "forbidden", "gone", "update_app", "session", "conflict"] as const;
export type SyncError = (typeof SYNC_ERRORS)[number];

/** The HTTP status each code is sent with. */
export const ERROR_STATUS: Record<SyncError, number> = {
  invalid: 400,
  too_large: 413,
  too_many: 422,
  account_full: 507,
  forbidden: 403,
  gone: 404,
  update_app: 426,
  session: 401,
  conflict: 409,
};

export const isSyncError = (v: unknown): v is SyncError => (SYNC_ERRORS as readonly unknown[]).includes(v);
