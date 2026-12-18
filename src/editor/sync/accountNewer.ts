/**
 * Whether the account has a newer copy of a pattern than this device (B68 §15.10): `at` is this device's copy's time
 * (undefined: none here), `known` the revision this device has of it. A revision this device already has — its own
 * save, come back with the pull stamped by the server's later clock — isn't newer, nor is anything over changes not
 * sent yet. Pure.
 */
export function accountNewer(at: number | undefined, known: { rev: number | null; pending?: boolean } | null, theirs: { rev?: number; updatedAt: number }): boolean {
  if (known?.pending) return false;
  if (at === undefined) return true;
  if (known && known.rev !== null && theirs.rev !== undefined && known.rev >= theirs.rev) return false;
  return at < theirs.updatedAt;
}
