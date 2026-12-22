import { resetPatternDb } from "../local/patternDb";
import { afterEach, describe, expect, it, vi, beforeEach } from "vitest";
import type { PatternFile } from "@/core/formats/json/serialize";
import type { PatternRepository, PatternSummary } from "../ports";
import { account, accountPatternApi, accountRevs, pendingDeletes, withAccount } from "./accountPatterns";

const file = (id: string) => ({ app: "stitchwork", id, name: id }) as unknown as PatternFile;
const summary = (id: string, updatedAt: number): PatternSummary => ({ id, name: id, w: 10, h: 10, updatedAt });

/** A browser library holding these patterns. */
const localWith = (items: PatternSummary[]): PatternRepository => ({
  list: async () => items,
  load: async (id) => file(id),
  save: async () => ({ ok: true }),
  remove: async () => {},
});

/** The account's API: lists `there`, records what's PUT, answers PUTs with `putOk`. */
function serverWith(there: PatternSummary[], putOk = true) {
  const put: string[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (init?.method === "PUT") {
      put.push(decodeURIComponent(url.split("/").pop()!));
      return new Response(putOk ? JSON.stringify({ rev: 1 }) : null, { status: putOk ? 200 : 500 });
    }
    return new Response(JSON.stringify(there), { status: 200 });
  });
  return put;
}

afterEach(() => {
  vi.unstubAllGlobals();
  account.signedIn = false;
});

beforeEach(() => resetPatternDb());

describe("patterns in the account", () => {
  it("a save says whether the account got it too; signed out it doesn't ask", async () => {
    const repo = withAccount(localWith([]));
    serverWith([], false);
    expect(await repo.save(file("a"))).toEqual({ ok: true });
    account.signedIn = true;
    expect(await repo.save(file("a"))).toEqual({ ok: true, account: false });
    serverWith([]);
    expect(await repo.save(file("a"))).toEqual({ ok: true, account: true, rev: 1 });
  });

  it("a save names the revision it was made over; refused when the account changed since, with the account's copy (SPEC §15.34)", async () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
    account.signedIn = true;
    let rev = 0;
    const bases: (string | null)[] = [];
    vi.stubGlobal("fetch", async (_url: string, init?: RequestInit) => {
      const base = new Headers(init?.headers).get("x-base-rev");
      bases.push(base);
      if (base !== null && Number(base) !== rev) return new Response(JSON.stringify({ rev, doc: file("theirs") }), { status: 409 });
      return new Response(JSON.stringify({ rev: ++rev }), { status: 200 });
    });
    const repo = withAccount(localWith([]));
    expect(await repo.save(file("a"))).toMatchObject({ account: true, rev: 1 });
    expect(await repo.save(file("a"))).toMatchObject({ account: true, rev: 2 });
    // another device saved meanwhile
    rev = 5;
    const r = await repo.save(file("a"));
    expect(r).toMatchObject({ ok: true, account: false, conflict: { rev: 5, doc: { id: "theirs" } } });
    expect(bases).toEqual([null, "1", "2"]);
    expect(accountRevs.get("a")).toEqual({ rev: 2, pending: true });
    // the account full: a new pattern is refused, kept in this browser (SPEC §15.35)
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ error: "patternLimit", max: 20 }), { status: 403 }));
    expect(await repo.save(file("new"))).toEqual({ ok: true, account: false, limit: 20 });
    vi.stubGlobal("fetch", async (_url: string, init?: RequestInit) => {
      const base = new Headers(init?.headers).get("x-base-rev");
      return Number(base) !== rev ? new Response(JSON.stringify({ rev, doc: file("theirs") }), { status: 409 }) : new Response(JSON.stringify({ rev: ++rev }), { status: 200 });
    });
    // the window that chose its version saves over the account's
    expect(await repo.save(file("a"), { base: 5 })).toMatchObject({ account: true, rev: 6 });
    expect(accountRevs.get("a")).toEqual({ rev: 6 });
  });

  it("catches up: browser copies clearly newer than the account's go up; browser-only patterns stay put", async () => {
    account.signedIn = true;
    const now = Date.now();
    const repo = withAccount(localWith([summary("cut-off", now), summary("same", now), summary("only-here", now)]));
    const put = serverWith([summary("cut-off", now - 60_000), summary("same", now - 1_000)]);
    await repo.catchUp!();
    expect(put).toEqual(["cut-off"]);
  });
});

describe("saves of one pattern, one at a time (refactor audit C1)", () => {
  const named = (name: string) => ({ ...file("a"), name }) as PatternFile;
  /** The account with a copy at revision 3; answers when told, a tick later. */
  function account3() {
    account.signedIn = true;
    accountRevs.set("a", { rev: 3 });
    const puts: { name: string; base: string | null }[] = [];
    let now = { rev: 3, doc: named("theirs") }, busy = 0, most = 0;
    vi.stubGlobal("fetch", async (_url: string, init?: RequestInit) => {
      if (init?.method !== "PUT") return new Response(JSON.stringify([summary("a", 1)]), { status: 200 });
      const doc = JSON.parse(init.body as string) as PatternFile, base = new Headers(init.headers).get("x-base-rev");
      puts.push({ name: doc.name, base });
      most = Math.max(most, ++busy);
      await new Promise((r) => setTimeout(r, 5));
      busy--;
      if (base !== null && Number(base) !== now.rev) return new Response(JSON.stringify(now), { status: 409 });
      now = { rev: now.rev + 1, doc };
      return new Response(JSON.stringify({ rev: now.rev }), { status: 200 });
    });
    return { puts, now: () => now, most: () => most, saveElsewhere: () => (now = { rev: now.rev + 1, doc: named("elsewhere") }) };
  }

  it("two overlapping saves: two requests in order, the second over the revision the first made", async () => {
    const there = account3();
    const [one, two] = await Promise.all([accountPatternApi.save(named("one")), accountPatternApi.save(named("two"))]);
    expect([one, two]).toEqual([{ ok: true, rev: 4 }, { ok: true, rev: 5 }]);
    expect(there.puts).toEqual([{ name: "one", base: "3" }, { name: "two", base: "4" }]);
    expect(there.most()).toBe(1);
    expect(accountRevs.get("a")).toEqual({ rev: 5 });
  });

  it("the open design: the editor still on the revision before the catch-up's isn't in conflict with its own change", async () => {
    const there = account3();
    let here = named("one");
    const repo = withAccount({ ...localWith([summary("a", 1)]), load: async () => here });
    // drawn offline: the save didn't get there
    const answers = globalThis.fetch;
    vi.stubGlobal("fetch", async () => Promise.reject(new TypeError("offline")));
    expect(await accountPatternApi.save(here, { base: 3 })).toEqual({ ok: false });
    vi.stubGlobal("fetch", answers);
    const up = repo.catchUp!();
    await vi.waitFor(() => expect(there.puts).toHaveLength(1));
    here = named("two");
    expect(await accountPatternApi.save(here, { base: 3 })).toEqual({ ok: true, rev: 5 });
    await up;
    expect(there.now()).toEqual({ rev: 5, doc: named("two") });
    expect(accountRevs.get("a")).toEqual({ rev: 5 });
  });

  it("a catch-up whose turn comes after a newer save sends nothing older", async () => {
    const there = account3();
    accountRevs.markPending("a");
    const saved = accountPatternApi.save(named("newer"));
    await accountPatternApi.sendWaiting("a", async () => named("older"));
    await saved;
    expect(there.puts.map((p) => p.name)).toEqual(["newer"]);
  });

  it("changed elsewhere meanwhile: a conflict as before — kept waiting, and not sent again over the same revision", async () => {
    const there = account3();
    accountRevs.markPending("a");
    there.saveElsewhere();
    const repo = withAccount(localWith([summary("a", 1)]));
    await repo.catchUp!();
    await repo.catchUp!();
    expect(there.puts).toHaveLength(1);
    expect(there.now().doc.name).toBe("elsewhere");
    expect(accountRevs.get("a")).toEqual({ rev: 3, pending: true });
    expect(await accountPatternApi.save(named("mine"), { base: 3 })).toMatchObject({ ok: false, conflict: { rev: 4 } });
  });
});

describe("this browser as the account's cache", () => {
  it("keeps the most recent few and the open one; signing out takes them all; never one newer than the account's", async () => {
    account.signedIn = true;
    const now = Date.now();
    const here = Array.from({ length: 13 }, (_, i) => summary(`p${i}`, now - i * 60_000));
    const removed: string[] = [];
    const local = { ...localWith([...here, summary("only-here", now), summary("newer-here", now)]), remove: async (id: string) => void removed.push(id) };
    serverWith([...here, summary("newer-here", now - 3_600_000)]);
    const repo = withAccount(local);
    expect(await repo.trimCache!({ keep: ["p12"] })).toEqual(["p10", "p11"]);
    removed.length = 0;
    expect(await repo.trimCache!({ all: true })).toHaveLength(13);
    expect(removed).not.toContain("only-here");
    expect(removed).not.toContain("newer-here");
  });

  it("removes nothing when the account can't be reached", async () => {
    account.signedIn = true;
    vi.stubGlobal("fetch", async () => new Response(null, { status: 500 }));
    const removed: string[] = [];
    const repo = withAccount({ ...localWith([summary("a", 1)]), remove: async (id: string) => void removed.push(id) });
    expect(await repo.trimCache!({ all: true })).toEqual([]);
    expect(removed).toEqual([]);
  });

  it("a delete made offline is kept, hidden meanwhile, and sent on the next catch-up; a 404 counts as done (mobile 1.2)", async () => {
    account.signedIn = true;
    let online = false;
    const deleted: string[] = [];
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      if (init?.method === "DELETE") {
        if (!online) throw new TypeError("offline");
        deleted.push(decodeURIComponent(url.split("/").pop()!));
        return new Response(null, { status: deleted.length === 1 ? 404 : 204 });
      }
      return new Response(JSON.stringify([summary("a", 1), summary("b", 1)]), { status: 200 });
    });
    const repo = withAccount(localWith([]));
    await repo.remove("a");
    await repo.remove("b");
    expect(pendingDeletes.all()).toEqual(["a", "b"]);
    expect((await repo.list()).map((p) => p.id)).toEqual([]);
    online = true;
    await repo.catchUp!();
    expect(deleted).toEqual(["a", "b"]);
    expect(pendingDeletes.all()).toEqual([]);
  });
});
