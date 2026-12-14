import type { SyncEngine, SyncStatus } from "@/editor/sync/engine";

/**
 * Online / offline as this tab has seen it (by engine), kept across the bar being drawn again on every page — not in
 * the component, or each page would say "You're offline" once more. `online`: the account was reached in this tab
 * (only going offline after that is said; a tab that starts offline has the bar's word). `noticed`: a toast about a
 * problem was shown since going offline — the "back online" word doesn't take its place.
 */
export interface Net { online: boolean; offline: boolean; waiting: number; noticed: boolean }
const nets = new WeakMap<SyncEngine, Net>();
export function netOf(engine: SyncEngine): Net {
  let n = nets.get(engine);
  if (!n) nets.set(engine, (n = { online: false, offline: false, waiting: 0, noticed: false }));
  return n;
}

/** What one status change says, if anything (pure: tested on its own). */
export function netMoment(net: Net, st: { state: SyncStatus["state"]; pending: number }): "wentOffline" | { backOnline: number } | null {
  if (st.state === "offline") {
    if (net.offline) {
      net.waiting = Math.max(net.waiting, st.pending);
      return null;
    }
    const said = net.online;
    Object.assign(net, { offline: true, waiting: st.pending, noticed: false });
    return said ? "wentOffline" : null;
  }
  if (st.state === "loading") return null;
  net.online = true;
  if (net.offline && st.state === "synced" && !st.pending) {
    const back = net.waiting && !net.noticed ? { backOnline: net.waiting } : null;
    Object.assign(net, { offline: false, waiting: 0, noticed: false });
    return back;
  }
  return null;
}
