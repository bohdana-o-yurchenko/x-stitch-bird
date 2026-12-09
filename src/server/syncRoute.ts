import { ERROR_STATUS, type SyncError } from "@/core/sync/errors";
import { PULL_PAGE } from "@/core/sync/records";
import { H, MAX_PUSH_CHANGES } from "@/core/sync/schema";
import type { Token } from "./sync";

/** A refused sync request: its code (B68 §13.3) with the status it goes with, and anything more (the server's copy). */
export const syncError = (error: SyncError, more: Record<string, unknown> = {}) => Response.json({ error, ...more }, { status: ERROR_STATUS[error] });

/** A gate's refusal (401, 403, 404) said with a sync code. */
export function asSyncError(r: Response): Response {
  return syncError(r.status === 401 ? "session" : r.status === 403 ? "forbidden" : "invalid");
}

const short = (v: string | null, max: number) => (v && v.length <= max && /^[\w.:@+~-]+$/.test(v) ? v : null);

/** The change token and schema a request carries (§7.5, §7.8). */
export function tokenOf(req: Request): Token {
  const schema = req.headers.get(H.schema);
  return {
    clientId: short(req.headers.get(H.clientId), 64),
    changeId: short(req.headers.get(H.changeId), 64),
    changeIds: (req.headers.get(H.changeIds) ?? "").split(",").flatMap((c) => short(c.trim(), 64) ?? []).slice(0, MAX_PUSH_CHANGES),
    appVersion: short(req.headers.get(H.appVersion), 20),
    schema: schema !== null && /^\d{1,5}$/.test(schema) ? Number(schema) : null,
  };
}

/** The base rev of a push: a whole number, or null when none was sent (an app from before: the old protocol). */
export function baseRevOf(req: Request): number | null | "bad" {
  const v = req.headers.get(H.baseRev);
  if (v === null) return null;
  return /^\d{1,9}$/.test(v) ? Number(v) : "bad";
}

/** The device a pull names (`x-client-id`, `x-device-label`, `x-pending`); null when it doesn't say. */
export function deviceOf(req: Request): { clientId: string; label: string; pending: number } | null {
  const { clientId } = tokenOf(req);
  if (!clientId) return null;
  let raw = req.headers.get(H.deviceLabel) ?? "";
  try {
    raw = decodeURIComponent(raw);
  } catch {}
  const label = raw.replace(/[^\p{L}\p{N} ·.,()-]/gu, "").slice(0, 60), pending = Number(req.headers.get(H.pending) ?? 0);
  return { clientId, label, pending: Number.isInteger(pending) && pending >= 0 ? Math.min(pending, 1e6) : 0 };
}

/** A pull's cursor and page size from its query; null when they aren't numbers it takes. */
export function pullQuery(url: string): { since: number; limit: number } | null {
  const q = new URL(url).searchParams, since = Number(q.get("since") ?? 0), limit = Number(q.get("limit") ?? PULL_PAGE);
  return Number.isInteger(since) && since >= 0 && Number.isInteger(limit) && limit >= 1 && limit <= PULL_PAGE ? { since, limit } : null;
}

/** One record's document at most this big, as JSON. */
export const MAX_RECORD = 100_000;
