import { isSyncError, type SyncError } from "./errors";
import type { SyncRecord } from "./records";

/*
 * Every answer to a push, sorted into what to do with it (B68 §13.1). One pure function, so each case is tested once.
 */

export type Outcome =
  | { do: "ok"; record: SyncRecord }
  /** A — transient: kept, sent again later. `offline`: the request never got through. */
  | { do: "retry"; why: "offline" | "timeout" | "server" | "busy"; after?: number }
  /** B — changed elsewhere: redone on their copy. */
  | { do: "conflict"; record: SyncRecord | null }
  /** C — refused: set aside, the item back to the server's copy. */
  | { do: "refused"; error: Extract<SyncError, "invalid" | "too_large" | "too_many" | "account_full" | "forbidden" | "gone"> }
  /** D — the whole sync stops until it's fixed. */
  | { do: "stop"; error: Extract<SyncError, "session" | "update_app"> };

/** What came back: an answer (status, body), or a request that threw (offline, aborted by the timeout). */
export type Answer = { status: number; body?: unknown; retryAfter?: number | null } | { thrown: "offline" | "timeout" };

export function classify(a: Answer): Outcome {
  if ("thrown" in a) return { do: "retry", why: a.thrown };
  const body = (a.body ?? {}) as { error?: unknown; record?: SyncRecord };
  // a 2xx without the stored record (a proxy, a page of an older server) isn't an answer to go on: tried again
  if (a.status >= 200 && a.status < 300) return a.body && typeof (a.body as SyncRecord).rev === "number" ? { do: "ok", record: a.body as SyncRecord } : { do: "retry", why: "server" };
  if (a.status === 429) return { do: "retry", why: "busy", ...(a.retryAfter ? { after: a.retryAfter * 1000 } : {}) };
  if (a.status >= 500 && a.status !== 507) return { do: "retry", why: "server" };
  const code: SyncError | null = isSyncError(body.error) ? body.error : null;
  if (code === "conflict" || (a.status === 409 && !code)) return { do: "conflict", record: body.record ?? null };
  if (code === "session" || a.status === 401) return { do: "stop", error: "session" };
  if (code === "update_app" || a.status === 426) return { do: "stop", error: "update_app" };
  if (code === "account_full" || a.status === 507) return { do: "refused", error: "account_full" };
  if (code === "forbidden" || a.status === 403) return { do: "refused", error: "forbidden" };
  if (code === "gone" || a.status === 404) return { do: "refused", error: "gone" };
  if (code === "too_large" || a.status === 413) return { do: "refused", error: "too_large" };
  if (code === "too_many" || a.status === 422) return { do: "refused", error: "too_many" };
  return { do: "refused", error: "invalid" };
}

/** The wait before the next try after `failures` in a row: 1 s, 2 s, 4 s … up to 5 min, ±20 % (A). */
export function backoff(failures: number, random = Math.random()): number {
  const base = Math.min(300_000, 1000 * 2 ** Math.max(0, failures - 1));
  return Math.round(base * (0.8 + random * 0.4));
}

/** A 409 again and again (another device keeps saving the item): redone at most this many times in a row (A7). */
export const MAX_REDO = 5;
/** The same entry failing the same way this many times is set aside (E5). */
export const MAX_SAME_FAILURE = 3;
/** Failing to connect this many times in a row while the browser says "online": offline after all (A2). */
export const OFFLINE_AFTER = 3;
/** Failing this long while online: "Not synced" (A3–A5). */
export const NOT_SYNCED_AFTER = 120_000;
/** A request with no answer by then has timed out (A3). */
export const TIMEOUT = 15_000;
