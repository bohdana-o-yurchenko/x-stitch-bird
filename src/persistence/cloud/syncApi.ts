import type { ItemKindId } from "@/core/items/items";
import type { Answer } from "@/core/sync/classify";
import { TIMEOUT } from "@/core/sync/classify";
import type { Item } from "@/core/sync/rebase";
import { H, SCHEMA } from "@/core/sync/schema";
import { APP_VERSION } from "@/core/release/version";

/*
 * The records engine's way to the account (B68 §7.7): the pull and the pushes, each carrying who's asking (§7.8) and
 * the app's schema (§7.5); an answer as it came (status and body), or "offline" / "timeout" when none did.
 */

export interface SyncDevice {
  clientId: () => string;
  /** A readable name for this browser ("Mac · Chrome"). */
  label: string;
}

async function call(url: string, init: RequestInit, device: SyncDevice, extra: Record<string, string> = {}): Promise<Answer> {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    const res = await fetch(url, {
      credentials: "same-origin",
      ...init,
      signal: ctl.signal,
      headers: { [H.clientId]: device.clientId(), [H.schema]: String(SCHEMA), [H.appVersion]: APP_VERSION, ...(init.body ? { "Content-Type": "application/json" } : {}), ...extra },
    });
    const body: unknown = await res.json().catch(() => null);
    const after = Number(res.headers.get("retry-after"));
    return { status: res.status, body, retryAfter: Number.isFinite(after) && after > 0 ? after : null };
  } catch {
    return { thrown: ctl.signal.aborted ? "timeout" : "offline" };
  } finally {
    clearTimeout(timer);
  }
}

export function syncApi(device: SyncDevice) {
  const item = (kind: ItemKindId, id: string) => `/api/items/${kind}/${encodeURIComponent(id)}`;
  const ids = (changeIds: string[]) => ({ [H.changeId]: changeIds[changeIds.length - 1] ?? "", [H.changeIds]: changeIds.join(",") });
  return {
    pull: (since: number, o: { pending: number }) => call(`/api/sync/pull?since=${since}`, { method: "GET" }, device, { [H.deviceLabel]: encodeURIComponent(device.label), [H.pending]: String(o.pending) }),
    put: (kind: ItemKindId, id: string, data: Item, baseRev: number, changeIds: string[]) => call(item(kind, id), { method: "PUT", body: JSON.stringify(data) }, device, { [H.baseRev]: String(baseRev), ...ids(changeIds) }),
    del: (kind: ItemKindId, id: string, baseRev: number, changeIds: string[]) => call(item(kind, id), { method: "DELETE" }, device, { [H.baseRev]: String(baseRev), ...ids(changeIds) }),
  };
}

/** This browser, as the person would name it: "iPhone · Safari", "Mac · Chrome" (data, not translated). */
export function deviceLabel(ua = typeof navigator === "undefined" ? "" : navigator.userAgent): string {
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "Browser";
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) && !/Chromium/.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  return `${os} · ${browser}`;
}

/** What a full download brings (B68 §15.3): counts and bytes by kind. */
export interface SyncManifest {
  seq: number;
  records: { n: number; bytes: number };
  patterns: { n: number; bytes: number };
  pictures: { n: number; bytes: number };
  inProgress: string[];
  recent: string[];
}

/** The account's manifest; null signed out or unreachable. */
export async function syncManifest(): Promise<SyncManifest | null> {
  try {
    const res = await fetch("/api/sync/manifest", { credentials: "same-origin" });
    return res.ok ? ((await res.json()) as SyncManifest) : null;
  } catch {
    return null;
  }
}
