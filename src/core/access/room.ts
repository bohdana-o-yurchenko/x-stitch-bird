/*
 * Room in an account (SPEC §15.35, quick wins QW5): one rule for the server and the app — the server refuses with it,
 * the app stops before anything is made, online or offline. Patterns: a hard number. Space: soft, capped — the last
 * thing added may go over by at most `OVERSHOOT`; once over, nothing new goes in.
 */

/** How far the last picture or file may take the space over its limit (bytes). */
export const OVERSHOOT = 5 * 1024 * 1024;

/** What an account holds against its limits, as known now. */
export interface Room {
  /** Patterns in the account, and new ones on their way to it (they take a place once they arrive). */
  patterns: number;
  maxPatterns: number;
  /** Space used, bytes (pictures and project files, one pool — B62), and what's on its way. */
  bytes: number;
  maxBytes: number;
}

export type RoomCheck = { ok: true } | { ok: false; reason: "patterns" | "space"; used: number; max: number; size?: number };

/** A new pattern fits while the account has fewer than its most. */
export function canAddPattern(r: Pick<Room, "patterns" | "maxPatterns">): RoomCheck {
  return r.patterns < r.maxPatterns ? { ok: true } : { ok: false, reason: "patterns", used: r.patterns, max: r.maxPatterns };
}

/** `size` more bytes fit while the space isn't full yet and they take it at most `OVERSHOOT` over. */
export function canAddBytes(r: Pick<Room, "bytes" | "maxBytes">, size: number): RoomCheck {
  return r.bytes < r.maxBytes && r.bytes + size <= r.maxBytes + OVERSHOOT ? { ok: true } : { ok: false, reason: "space", used: r.bytes, max: r.maxBytes, size };
}

/** How full, 0–1 (over the limit: 1): the closer-to-full of the two. */
export const roomShare = (r: Room) => Math.min(1, Math.max(r.patterns / r.maxPatterns, r.bytes / r.maxBytes));

/** Nearly full: over this share — the bar turns yellow, and only from then on it's in the pages' bar. */
export const NEARLY_FULL = 0.75;
export type RoomLevel = "ok" | "high" | "full";
/** How a share reads: `ok`, `high` (nearly full: over 75 %), `full`. */
export const roomLevel = (share: number): RoomLevel => (share >= 1 ? "full" : share > NEARLY_FULL ? "high" : "ok");
