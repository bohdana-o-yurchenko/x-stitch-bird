import type { BrowserContext, Route } from "@playwright/test";
import type { ItemKindId } from "../../src/core/items/items";
import { H } from "../../src/core/sync/schema";
import { SyncServer } from "../support/syncServer";

/*
 * A signed-in account for e2e, answered in the test (no database): the session, the access, and the records engine's
 * routes — the pull and the pushes — kept by the same model of the server the unit tests use. `fail(n)` makes the next
 * n pushes answer 500. Anything else under /api answers [].
 */
export async function signedInAccount(context: BrowserContext, o: { stitch?: boolean; server?: SyncServer } = {}) {
  const server = o.server ?? new SyncServer();
  let failing = 0;
  const pushes: { method: string; id: string; base: string | null }[] = [];
  // the account's devices are the server's, whichever browser asks
  const devices = ((server as SyncServer & { devices?: Record<string, string> }).devices ??= {});
  /** The next pushes answer this instead (a status and a body), once each. */
  const answers: { status: number; json: unknown }[] = [];
  await context.route("**/api/**", (r) => r.fulfill({ json: [] }));
  await context.route("**/api/auth/get-session*", (r) => r.fulfill({ json: { session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "u", email: "e2e@example.com", name: "", emailVerified: true } } }));
  await context.route("**/api/account/access", (r) => r.fulfill({ json: { plan: "pro", admin: true, roles: { design: "use", stitch: o.stitch === false ? "none" : "use" } } }));
  await context.route("**/api/usage", (r) => r.fulfill({ json: { patterns: 0, maxPatterns: 500, photos: 0, maxPhotos: 2147483648, plan: "pro" } }));
  await context.route("**/api/sync/pull*", (r) => {
    const h = r.request().headers();
    if (h[H.clientId] && h[H.deviceLabel]) devices[h[H.clientId]!] = decodeURIComponent(h[H.deviceLabel]!);
    return r.fulfill({ json: { ...server.pull(Number(new URL(r.request().url()).searchParams.get("since") ?? 0)), devices } });
  });
  await context.route(/\/api\/items\/[a-z]+\/[^/?]+$/, async (r: Route) => {
    const req = r.request(), base = req.headers()[H.baseRev] ?? null;
    const [, kind, id] = /\/api\/items\/([a-z]+)\/([^/?]+)$/.exec(new URL(req.url()).pathname)!;
    pushes.push({ method: req.method(), id: decodeURIComponent(id!), base });
    if (base === null) return r.fulfill({ status: 204 });
    if (failing > 0) {
      failing--;
      return r.fulfill({ status: 500, json: { error: "down" } });
    }
    const instead = answers.shift();
    if (instead) return r.fulfill(instead);
    const ids = (req.headers()[H.changeIds] ?? "").split(",").filter(Boolean);
    const a = server.push(kind as ItemKindId, decodeURIComponent(id!), req.method() === "DELETE" ? null : req.postDataJSON(), Number(base), ids, req.headers()[H.clientId] ?? "");
    return r.fulfill("thrown" in a ? { status: 500 } : { status: a.status, json: a.body });
  });
  return { server, pushes, fail: (n: number) => void (failing = n), answer: (status: number, json: unknown) => void answers.push({ status, json }) };
}

/** The account's records already there when the page opens. */
export function seed(server: SyncServer, kind: ItemKindId, items: ({ id: string } & Record<string, unknown>)[]) {
  for (const item of items) server.push(kind, item.id, item, 0, [`seed-${item.id}`], "seed");
}

/** The installed app's own window (B68 §14: offline allowed there): `display-mode: standalone` says so. */
export async function asInstalled(context: BrowserContext) {
  await context.addInitScript(() => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (q: string) => {
      const m = real(q);
      if (!q.includes("display-mode: standalone")) return m;
      return new Proxy(m, { get: (t, k) => (k === "matches" ? true : typeof Reflect.get(t, k) === "function" ? (Reflect.get(t, k) as (...a: unknown[]) => unknown).bind(t) : Reflect.get(t, k)) });
    };
  });
}

/** A pull's one page with these records (kind → documents), for specs that answer the routes themselves. */
export function pullPage(records: Partial<Record<ItemKindId, ({ id: string } & Record<string, unknown>)[]>>) {
  let seq = 0;
  const list = Object.entries(records).flatMap(([kind, items]) => items!.map((data) => ({ kind, id: data.id, v: 1, rev: 1, seq: ++seq, data, deleted: false })));
  return (since: number) => (since ? { records: [], patterns: [], next: since, more: false } : { records: list, patterns: [], next: seq, more: false });
}
