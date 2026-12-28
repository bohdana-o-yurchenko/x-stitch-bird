import { describe, expect, it, vi } from "vitest";
import { backoff, classify } from "@/core/sync/classify";
import type { Item } from "@/core/sync/rebase";
import type { ItemKindId } from "@/core/items/items";
import { SyncServer, type Fate } from "../../../tests/support/syncServer";
import { SyncEngine, type SyncEvent } from "./engine";
import { MemoryStore } from "@/core/sync/store";

/* B68 §16.2 B: the engine — the §7.9 table, the notice check (§7.7), classify and back-off (§13.1). */

const of = { what: "thread", ref: "dmc:310" };
const ID = "stash:dmc:310";
const DMC = { brand: "DMC" };

function device(server: SyncServer, fate?: () => Fate, store = new MemoryStore(), kinds: ItemKindId[] = ["stash"]) {
  let clientId = "";
  const events: SyncEvent[] = [];
  const e = new SyncEngine({ store, transport: { pull: (s, o) => server.transport(clientId, fate).pull(s, o), put: (...a) => server.transport(clientId, fate).put(...a), del: (...a) => server.transport(clientId, fate).del(...a) }, kinds, setTimeout: () => null, clearTimeout: () => {}, random: () => 0.5 });
  e.onEvent((x) => events.push(x));
  return { e, store, events, async ready() {
    await e.ready;
    clientId = e.clientId;
  } };
}
const step = (n: number): [string, unknown[]] => ["stash.step", [of, "skein", n, DMC]];
const skeins = (e: SyncEngine) => (e.get("stash", ID) as { skeins?: number } | null)?.skeins ?? 0;

describe("the local copies (§7.9)", () => {
  it("a change here: the item and its entry in one write; seen at once; view = rebase(server, entries)", async () => {
    const s = new SyncServer(), a = device(s);
    await a.ready();
    await a.e.apply("stash", ID, ...step(2));
    expect(skeins(a.e)).toBe(2);
    expect(a.e.pending()).toBe(1);
    const stored = await a.store.load();
    expect(stored.outbox).toHaveLength(1);
    expect(stored.records[0]).toMatchObject({ server: null, view: { skeins: 2 } });
  });

  it("a crash in the middle of a change: neither the item nor the entry (one transaction, I1)", async () => {
    const s = new SyncServer(), a = device(s);
    await a.ready();
    a.store.failWrites = 1;
    await expect(a.e.apply("stash", ID, ...step(1))).rejects.toThrow();
    expect(skeins(a.e)).toBe(0);
    expect((await a.store.load()).outbox).toEqual([]);
  });

  it("push answered 200: the answer is the server's copy, the entry gone, no view left", async () => {
    const s = new SyncServer(), a = device(s);
    await a.ready();
    await a.e.apply("stash", ID, ...step(2));
    await a.e.sync();
    const r = (await a.store.load()).records[0]!;
    expect(r).toMatchObject({ rev: 1, server: { skeins: 2 } });
    expect(r.view).toBeUndefined();
    expect(a.e.pending()).toBe(0);
    expect(s.items("stash").get(ID)).toMatchObject({ skeins: 2 });
  });

  it("push answered 409: redone on their copy — −1 and −1 are −2 — and silent (both relative)", async () => {
    const s = new SyncServer(), a = device(s), b = device(s);
    await a.ready();
    await b.ready();
    await a.e.apply("stash", ID, ...step(3));
    await a.e.sync();
    await b.e.sync();
    await a.e.apply("stash", ID, ...step(-1));
    await b.e.apply("stash", ID, ...step(-1));
    await a.e.sync();
    await b.e.sync();
    await a.e.sync();
    expect(s.items("stash").get(ID)).toMatchObject({ skeins: 1 });
    expect([skeins(a.e), skeins(b.e)]).toEqual([1, 1]);
    expect([...a.events, ...b.events]).toEqual([]);
  });

  it("a pull brings the item with entries waiting: redone on it; entries keep going up", async () => {
    const s = new SyncServer(), a = device(s), b = device(s);
    await a.ready();
    await b.ready();
    await a.e.apply("stash", ID, ...step(5));
    await a.e.sync();
    // b is offline: its change waits
    let fateB: Fate = "drop";
    const b2 = device(s, () => fateB, b.store);
    await b2.ready();
    await b2.e.apply("stash", ID, ...step(1));
    await b2.e.sync();
    expect(b2.e.status()).toMatchObject({ pending: 1 });
    fateB = "ok";
    await b2.e.sync();
    expect(s.items("stash").get(ID)).toMatchObject({ skeins: 6 });
    expect(b2.e.pending()).toBe(0);
  });

  it("push refused: set aside in Problems (nothing typed lost), the screen back to the server's copy", async () => {
    const s = new SyncServer(), a = device(s);
    await a.ready();
    await a.e.apply("stash", ID, "stash.put", [{ id: ID, what: "thread", ref: "dmc:310", skeins: 1, metres: 0 }]);
    await a.e.sync();
    await a.e.apply("stash", ID, "stash.put", [{ id: ID, what: "thread", ref: "dmc:310", skeins: -5, metres: 0 }]);
    await a.e.sync();
    expect(a.e.problems()).toHaveLength(1);
    expect(a.e.problems()[0]).toMatchObject({ error: "invalid", entry: { change: "stash.put", args: [{ skeins: -5 }] } });
    expect(skeins(a.e)).toBe(1);
    expect(a.e.status().state).toBe("attention");
    expect(a.events.map((x) => x.type)).toEqual(["problem"]);
    await a.e.discardProblem(a.e.problems()[0]!.key!);
    expect(a.e.status().state).toBe("synced");
  });

  it("made and removed here before it ever went up: nothing is sent", async () => {
    const s = new SyncServer(), a = device(s);
    await a.ready();
    await a.e.apply("stash", ID, ...step(1));
    await a.e.apply("stash", ID, "stash.remove", []);
    await a.e.sync();
    expect([s.rows.size, a.e.pending(), a.e.get("stash", ID)]).toEqual([0, 0, null]);
  });
});

describe("transient failures (§13.1 A)", () => {
  it("offline: kept, retried; the answer lost: sent again, applied once (A6)", async () => {
    const s = new SyncServer();
    const fates: Fate[] = ["drop", /* pull */ "ok", /* put: applied, the answer lost */ "lose", /* pull */ "ok", /* put again */ "ok"];
    const a = device(s, () => fates.shift() ?? "ok");
    await a.ready();
    await a.e.apply("stash", ID, ...step(1));
    await a.e.sync();
    expect(a.e.pending()).toBe(1);
    await a.e.sync();
    expect(s.items("stash").get(ID)).toMatchObject({ skeins: 1 });
    expect(a.e.pending()).toBe(1);
    // the next pull brings it back: confirmed there, never counted twice
    await a.e.sync();
    expect(s.items("stash").get(ID)).toMatchObject({ skeins: 1 });
    expect(s.rows.get(`stash/${ID}`)!.rev).toBe(1);
    expect(a.e.pending()).toBe(0);
    expect(skeins(a.e)).toBe(1);
  });

  it("three failed connections while 'online': offline after all (A2); back: synced", async () => {
    const s = new SyncServer();
    let fate: Fate = "drop";
    const a = device(s, () => fate);
    await a.ready();
    for (let i = 0; i < 3; i++) await a.e.sync();
    expect(a.e.status().state).toBe("offline");
    fate = "ok";
    a.e.wake();
    await a.e.sync();
    expect(a.e.status().state).toBe("synced");
  });

  it("the browser says offline: nothing is asked, the first pull counts as failed; back online, it syncs", async () => {
    const s = new SyncServer();
    let online = false, asked = 0;
    const transport = s.transport("c");
    const e = new SyncEngine({ store: new MemoryStore(), transport: { pull: (...a) => (asked++, transport.pull(...a)), put: (...a) => transport.put(...a), del: (...a) => transport.del(...a) }, kinds: ["stash"], online: () => online, setTimeout: () => null, clearTimeout: () => {}, random: () => 0.5 });
    await e.ready;
    await e.sync();
    await e.sync();
    expect(asked).toBe(0);
    expect(e.status()).toMatchObject({ state: "offline", firstPullFailed: true });
    online = true;
    e.wake();
    await e.sync();
    expect(asked).toBeGreaterThan(0);
    expect(e.status().state).toBe("synced");
  });
});

describe("offline on a phone (mobile 3.6)", () => {
  it("while the browser says offline no request goes and no timer is set to try again — it wakes on 'online'; the longest wait between tries is five minutes", async () => {
    const s = new SyncServer();
    let online = false, asked = 0;
    const timers: number[] = [];
    const transport = s.transport("c");
    const e = new SyncEngine({ store: new MemoryStore(), transport: { pull: (...a) => (asked++, transport.pull(...a)), put: (...a) => transport.put(...a), del: (...a) => transport.del(...a) }, kinds: ["stash"], online: () => online, setTimeout: ((_f: unknown, ms: number) => (timers.push(ms), null)) as never, clearTimeout: () => {}, random: () => 0.5 });
    await e.ready;
    const before = timers.length;
    await e.apply("stash", ID, ...step(1));
    await e.sync();
    await e.sync();
    expect(asked).toBe(0);
    // (the change itself asks for a sync soon; nothing is scheduled to retry while offline)
    expect(timers.slice(before).filter((ms) => ms > 1000)).toEqual([]);
    expect(Math.max(...[1, 2, 5, 10, 50, 500].map((n) => backoff(n, 1)))).toBeLessThanOrEqual(300_000 * 1.2);
    online = true;
    e.wake();
    await e.sync();
    expect(e.status().state).toBe("synced");
  });
});

describe("the notice check (§7.7)", () => {
  /** The loose metres typed in: a field set, not added to. */
  const metres = (n: number): [string, unknown[]] => ["stash.patch", [{ metres: { set: n } }]];
  async function two() {
    const s = new SyncServer(), a = device(s), b = device(s);
    await a.ready();
    await b.ready();
    await a.e.apply("stash", ID, ...step(2));
    await a.e.sync();
    await b.e.sync();
    return { s, a, b };
  }

  it("set, a field the other device didn't touch: both apply, silent", async () => {
    const { a, b } = await two();
    await a.e.apply("stash", ID, ...metres(5));
    await b.e.apply("stash", ID, ...step(1));
    await b.e.sync();
    await a.e.sync();
    expect(a.e.get("stash", ID)).toMatchObject({ skeins: 3, metres: 5 });
    expect(a.events).toEqual([]);
  });

  it("set, the same field changed on both: ours wins, and we're told — with their copy, for Keep theirs (B2)", async () => {
    const { a, b } = await two();
    await b.e.apply("stash", ID, ...metres(4));
    await b.e.sync();
    await a.e.apply("stash", ID, ...metres(5));
    await a.e.sync();
    expect(a.e.get("stash", ID)).toMatchObject({ metres: 5 });
    expect(a.events).toEqual([{ type: "notice", notice: expect.objectContaining({ kind: "overridden", fields: ["metres"], by: b.e.clientId, theirs: expect.objectContaining({ metres: 4 }) }) }]);
    expect(b.events).toEqual([]);
  });

  it("deleted elsewhere, a change here has nothing to do: not applied, told (B3)", async () => {
    const { a, b } = await two();
    await b.e.apply("stash", ID, "stash.remove", []);
    await b.e.sync();
    await a.e.apply("stash", ID, ...metres(5));
    await a.e.sync();
    expect(a.e.get("stash", ID)).toBeNull();
    expect(a.events.map((x) => x.type === "notice" && x.notice.kind)).toEqual(["deletedElsewhere"]);
  });

  it("deleted here, changed elsewhere since: the delete wins, told (B4)", async () => {
    const { a, b } = await two();
    await b.e.apply("stash", ID, ...step(1));
    await b.e.sync();
    await a.e.apply("stash", ID, "stash.remove", []);
    await a.e.sync();
    expect(a.e.get("stash", ID)).toBeNull();
    expect(a.events.map((x) => x.type === "notice" && x.notice.kind)).toEqual(["deletedChanged"]);
  });

  it("two devices take the last skein: clamped at 0, told (B5)", async () => {
    const s = new SyncServer(), a = device(s), b = device(s);
    await a.ready();
    await b.ready();
    await a.e.apply("stash", ID, ...step(1));
    await a.e.sync();
    await b.e.sync();
    await a.e.apply("stash", ID, ...step(-1));
    await b.e.apply("stash", ID, ...step(-1));
    await a.e.sync();
    await b.e.sync();
    expect(s.items("stash").has(ID)).toBe(false);
    expect(b.events.map((x) => x.type === "notice" && x.notice.kind)).toEqual(["clamped"]);
  });
});

describe("classify and back-off (§13.1)", () => {
  const r = { kind: "stash", id: "x", v: 1, rev: 1, seq: 1, data: { id: "x" }, deleted: false } as const;
  it.each([
    [{ thrown: "offline" }, { do: "retry", why: "offline" }],
    [{ thrown: "timeout" }, { do: "retry", why: "timeout" }],
    [{ status: 500 }, { do: "retry", why: "server" }],
    [{ status: 503 }, { do: "retry", why: "server" }],
    [{ status: 429, retryAfter: 7 }, { do: "retry", why: "busy", after: 7000 }],
    [{ status: 200, body: r }, { do: "ok", record: r }],
    [{ status: 409, body: { error: "conflict", record: r } }, { do: "conflict", record: r }],
    [{ status: 400, body: { error: "invalid" } }, { do: "refused", error: "invalid" }],
    [{ status: 413, body: { error: "too_large" } }, { do: "refused", error: "too_large" }],
    [{ status: 422, body: { error: "too_many" } }, { do: "refused", error: "too_many" }],
    [{ status: 507, body: { error: "account_full" } }, { do: "refused", error: "account_full" }],
    [{ status: 403, body: { error: "forbidden" } }, { do: "refused", error: "forbidden" }],
    [{ status: 404, body: { error: "gone" } }, { do: "refused", error: "gone" }],
    [{ status: 401, body: { error: "session" } }, { do: "stop", error: "session" }],
    [{ status: 426, body: { error: "update_app" } }, { do: "stop", error: "update_app" }],
  ] as const)("%j → %j", (answer, out) => expect(classify(answer as never)).toEqual(out));

  it("back-off: 1, 2, 4 … up to 5 min, with jitter", () => {
    expect([1, 2, 3, 4, 20].map((n) => backoff(n, 0.5))).toEqual([1000, 2000, 4000, 8000, 300_000]);
    expect(backoff(1, 0)).toBe(800);
    expect(backoff(1, 1)).toBe(1200);
  });

  it("signed out (D1): the sync stops, changes kept; resumed, they go up", async () => {
    const s = new SyncServer();
    let out = true;
    const a = device(s);
    await a.ready();
    const t = s.transport(a.e.clientId);
    const e = new SyncEngine({ store: a.store, kinds: ["stash"], setTimeout: () => null, clearTimeout: () => {},
      transport: { pull: (x, o) => (out ? Promise.resolve({ status: 401, body: { error: "session" } }) : t.pull(x, o)), put: t.put, del: t.del } });
    await e.ready;
    let told = 0;
    e.onEvent((x) => void (x.type === "stopped" && told++));
    await e.apply("stash", ID, ...step(1));
    await e.sync();
    expect(e.status()).toMatchObject({ state: "attention", stopped: "session", pending: 1 });
    // tried again, refused again: the same end of the session, not told a second time
    e.resume();
    await e.sync();
    expect(e.status()).toMatchObject({ stopped: "session" });
    expect(told).toBe(1);
    out = false;
    e.resume();
    await e.sync();
    expect(e.status()).toMatchObject({ state: "synced", stopped: null, pending: 0 });
    // it ends again later: that is news
    out = true;
    e.resume();
    await e.sync();
    expect(told).toBe(2);
  });
});

describe("a new device", () => {
  it("its first pull reads every record; until then the kind isn't whole", async () => {
    const s = new SyncServer(), a = device(s);
    await a.ready();
    for (let i = 0; i < 3; i++) await a.e.apply("stash", `stash:dmc:${i}`, "stash.step", [{ what: "thread", ref: `dmc:${i}` }, "skein", 1, DMC]);
    await a.e.sync();
    const b = device(s);
    await b.ready();
    expect(b.e.hasKind("stash")).toBe(false);
    await b.e.sync();
    expect(b.e.hasKind("stash")).toBe(true);
    expect([...b.e.items("stash").keys()].sort()).toEqual(["stash:dmc:0", "stash:dmc:1", "stash:dmc:2"]);
  });

  it("an item from a newer app: update_app, not saved over (D2)", async () => {
    const s = new SyncServer(), a = device(s);
    await a.ready();
    s.rows.set(`stash/${ID}`, { kind: "stash", id: ID, v: 99, rev: 1, seq: ++s.seq, data: { id: ID } as Item, deleted: false, recent: [] });
    await a.e.sync();
    expect(a.e.status()).toMatchObject({ stopped: "update_app" });
    expect(a.e.get("stash", ID)).toBeNull();
  });
});

describe("changes in a row", () => {
  it("two applied without waiting: the second runs on what the first made (I2)", async () => {
    const s = new SyncServer(), a = device(s);
    await a.ready();
    const one = a.e.apply("stash", ID, ...step(1)), two = a.e.apply("stash", ID, ...step(2));
    await Promise.all([one, two]);
    expect(skeins(a.e)).toBe(3);
    const { records, outbox } = await a.store.load();
    expect(records[0]!.view).toMatchObject({ skeins: 3 });
    expect(outbox).toHaveLength(2);
  });
});

describe("a whole read of the account's patterns (mobile 1.9)", () => {
  it("the first pull names every pattern the account has now; a later one doesn't", async () => {
    const s = new SyncServer(), seen: string[][] = [];
    s.savePattern({ id: "owl", name: "Owl" } as never);
    s.savePattern({ id: "bird", name: "Bird" } as never);
    s.deletePattern("bird");
    let clientId = "";
    const e = new SyncEngine({ store: new MemoryStore(), transport: { pull: (c, o) => s.transport(clientId).pull(c, o), put: (...a) => s.transport(clientId).put(...a), del: (...a) => s.transport(clientId).del(...a) }, kinds: ["stash"], setTimeout: () => null, clearTimeout: () => {}, random: () => 0.5, onPatternsFull: async (live) => void seen.push(live) });
    await e.ready;
    clientId = e.clientId;
    await e.sync();
    expect(seen).toEqual([["owl"]]);
    await e.sync();
    expect(seen).toHaveLength(1);
  });
});

describe("notices are kept until answered (B69 H1, H2)", () => {
  const W = "want:dmc:310";
  const want = (n: number) => ({ id: W, what: "thread", ref: "dmc:310", unit: "skeins", n, at: 1 });

  async function two() {
    const s = new SyncServer(), a = device(s, undefined, new MemoryStore(), ["want"]), b = device(s, undefined, new MemoryStore(), ["want"]);
    await a.ready();
    await b.ready();
    await a.e.apply("want", W, "want.put", [want(1)]);
    await a.e.sync();
    await b.e.sync();
    return { s, a, b };
  }
  const patch = (n: number): [string, unknown[]] => ["want.patch", [{ n: { set: n } }]];

  it("deleted elsewhere (B3): the dropped change is in Problems with the copy, after a reload too; Restore puts that kind back", async () => {
    const { s, a, b } = await two();
    await b.e.apply("want", W, "want.remove", []);
    await b.e.sync();
    await a.e.apply("want", W, ...patch(4));
    await a.e.sync();
    expect(a.e.pending()).toBe(0);
    const stored = await a.store.problems();
    expect(stored).toMatchObject([{ notice: { kind: "deletedElsewhere", itemKind: "want", ours: { n: 4 } }, entry: { kind: "want", change: "want.patch" } }]);
    await a.e.answerProblem(stored[0]!.key!);
    await a.e.sync();
    await b.e.sync();
    expect(a.e.problems()).toEqual([]);
    expect(s.items("want").get(W)).toMatchObject({ n: 4 });
    expect(b.e.get("want", W)).toMatchObject({ n: 4 });
  });

  it("a project deleted elsewhere (with its days), changed here: Restore it brings back the project and its days (mobile 1.8)", async () => {
    const P = "project:wood0001", D1 = "progress:wood0001:2026-12-01", D2 = "progress:wood0001:2026-12-02";
    const kinds: ItemKindId[] = ["project", "progress"];
    const s = new SyncServer(), a = device(s, undefined, new MemoryStore(), kinds), b = device(s, undefined, new MemoryStore(), kinds);
    await a.ready();
    await b.ready();
    const day = (id: string, d: string) => ({ id, project: P, day: d, stitches: 10 });
    await a.e.apply("project", P, "project.put", [{ id: P, name: "Storks", status: "active", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, created: 1 }]);
    await a.e.apply("progress", D1, "progress.put", [day(D1, "2026-12-01")]);
    await a.e.apply("progress", D2, "progress.put", [day(D2, "2026-12-02")]);
    await a.e.sync();
    await b.e.sync();
    // B deletes the project and its days; A, meanwhile, renamed it
    await b.e.apply("project", P, "project.remove", []);
    await b.e.apply("progress", D1, "progress.remove", []);
    await b.e.apply("progress", D2, "progress.remove", []);
    await b.e.sync();
    await a.e.apply("project", P, "project.patch", [{ name: { set: "White storks" } }]);
    await a.e.sync();
    expect(a.e.get("progress", D1)).toBeNull();
    const [problem] = a.e.problems();
    expect(problem).toMatchObject({ notice: { kind: "deletedElsewhere", itemKind: "project" } });
    await a.e.answerProblem(problem!.key!);
    await a.e.sync();
    expect(s.items("project").get(P)).toMatchObject({ name: "White storks" });
    expect([...s.items("progress").keys()].sort()).toEqual([D1, D2]);
  });

  it("changed on both (B2): Keep theirs puts back only their fields", async () => {
    const { s, a, b } = await two();
    await b.e.apply("want", W, ...patch(7));
    await b.e.sync();
    await a.e.apply("want", W, ...patch(2));
    await a.e.sync();
    expect(a.e.problems()).toMatchObject([{ notice: { kind: "overridden", itemKind: "want" } }]);
    await a.e.answerProblem(a.e.problems()[0]!.key!);
    await a.e.sync();
    expect(a.e.problems()).toEqual([]);
    expect(s.items("want").get(W)).toMatchObject({ n: 7 });
  });

  /** Changed on both: B's 7 is in the account, A's 2 wins and asks. */
  async function clash(server?: (s: SyncServer) => void) {
    const { s, a, b } = await two();
    server?.(s);
    await b.e.apply("want", W, ...patch(7));
    await b.e.sync();
    await a.e.apply("want", W, ...patch(2));
    await a.e.sync();
    return { s, a, b, key: a.e.problems()[0]!.key! };
  }
  const n = (e: SyncEngine) => (e.get("want", W) as { n?: number } | null)?.n;

  it("a conflict says when each side was changed (redesign L9)", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      const { a, b } = await two();
      vi.setSystemTime(new Date(2026, 11, 26, 13, 52));
      const theirs = Date.now();
      await b.e.apply("want", W, ...patch(7));
      await b.e.sync();
      vi.setSystemTime(new Date(2026, 11, 26, 14, 20));
      const mine = Date.now();
      await a.e.apply("want", W, ...patch(2));
      vi.setSystemTime(new Date(2026, 11, 26, 15, 0));
      await a.e.sync();
      expect(a.e.problems()[0]!.notice).toMatchObject({ kind: "overridden", by: b.e.clientId, at: theirs, mineAt: mine });
    } finally {
      vi.useRealTimers();
    }
  });

  it("a server from before the times: the same conflict and answers, only without theirs", async () => {
    const { s, a, key } = await clash((x) => (x.noTimes = true));
    const notice = a.e.problems()[0]!.notice!;
    expect(notice).toMatchObject({ kind: "overridden", theirs: { n: 7 }, mineAt: expect.any(Number) });
    expect(notice).not.toHaveProperty("at");
    await a.e.answerProblem(key);
    await a.e.sync();
    expect(s.items("want").get(W)).toMatchObject({ n: 7 });
  });

  it("an app that doesn't know a field of the answer passes it by: nothing of it is kept in the item or sent back", async () => {
    const { s, a, b } = await two();
    const push = s.push.bind(s), pull = s.pull.bind(s), sent: unknown[] = [];
    s.push = (...x) => {
      sent.push(x[2]);
      const r = push(...x) as { status: number; body: Record<string, unknown> };
      return { ...r, body: { ...r.body, later: 1 } };
    };
    s.pull = (...x) => ({ ...pull(...x), later: 1, records: pull(...x).records.map((r) => ({ ...r, later: 1 })) });
    await b.e.apply("want", W, ...patch(7));
    await b.e.sync();
    await a.e.sync();
    await a.e.apply("want", W, ...patch(8));
    await a.e.sync();
    expect([n(a.e), s.items("want").get(W)]).toEqual([8, want(8)]);
    expect(sent).toEqual([want(7), want(8)]);
    expect(JSON.stringify(await a.store.load())).not.toMatch(/later|updatedAt/);
  });

  it("Take theirs, then Undo: mine is back in the account too, and the question with it (redesign L9)", async () => {
    const { s, a, key } = await clash();
    const undo = await a.e.answerProblem(key);
    await a.e.sync();
    expect([n(a.e), a.e.problems().length]).toEqual([7, 0]);
    await undo!();
    await a.e.sync();
    expect(s.items("want").get(W)).toMatchObject({ n: 2 });
    expect(a.e.problems()).toMatchObject([{ notice: { kind: "overridden", theirs: { n: 7 } } }]);
    // asked again, it can be answered again — after a reload too
    expect(await a.store.problems()).toHaveLength(1);
    await a.e.answerProblem(a.e.problems()[0]!.key!);
    expect(n(a.e)).toBe(7);
  });

  it("Undo of Take theirs leaves what was changed since", async () => {
    const { a, key } = await clash();
    const undo = await a.e.answerProblem(key);
    await a.e.apply("want", W, ...patch(9));
    await undo!();
    expect(n(a.e)).toBe(9);
  });

  it("Keep mine: the question goes, nothing else changes; Undo asks again", async () => {
    const { a, key } = await clash();
    const undo = await a.e.keepProblem(key);
    expect([n(a.e), a.e.problems().length, a.e.pending()]).toEqual([2, 0, 0]);
    await undo!();
    expect(n(a.e)).toBe(2);
    expect(a.e.problems()).toMatchObject([{ notice: { kind: "overridden" } }]);
  });

  it("Undo after the item was removed: it isn't brought back, and nothing is asked about it", async () => {
    const { a, key } = await clash();
    const undo = await a.e.answerProblem(key);
    await a.e.apply("want", W, "want.remove", []);
    await undo!();
    expect([a.e.get("want", W), a.e.problems()]).toEqual([null, []]);
  });

  it("deleted here, changed elsewhere (B4): Undo delete brings their copy back", async () => {
    const { s, a, b } = await two();
    await b.e.apply("want", W, ...patch(7));
    await b.e.sync();
    await a.e.apply("want", W, "want.remove", []);
    await a.e.sync();
    expect(a.e.problems()).toMatchObject([{ notice: { kind: "deletedChanged", itemKind: "want" } }]);
    await a.e.answerProblem(a.e.problems()[0]!.key!);
    await a.e.sync();
    expect(s.items("want").get(W)).toMatchObject({ n: 7 });
  });

  it("both removed it: nothing to answer, nothing kept", async () => {
    const { a, b } = await two();
    await b.e.apply("want", W, "want.remove", []);
    await b.e.sync();
    await a.e.apply("want", W, "want.remove", []);
    await a.e.sync();
    expect([a.e.pending(), a.e.problems()]).toEqual([0, []]);
  });
});

describe("pattern rows in the pull (B69 H3)", () => {
  const doc = { id: "p1", name: "Bird", w: 5, h: 5 };

  it("passed on, tombstones too; the cursor stays when they can't be applied", async () => {
    const s = new SyncServer(), seen: unknown[] = [];
    let broken = true;
    const transport = s.transport("c");
    const e = new SyncEngine({ store: new MemoryStore(), transport, kinds: ["stash"], setTimeout: () => null, clearTimeout: () => {}, random: () => 0.5, onPatterns: async (rows) => {
      if (broken) throw new Error("not yet");
      seen.push(...rows);
    } });
    await e.ready;
    s.savePattern(doc);
    s.deletePattern("p1");
    await e.sync();
    expect(e.metaNow().cursor).toBe(0);
    broken = false;
    await e.sync();
    expect(seen).toMatchObject([{ id: "p1", deleted: true, rev: 2 }]);
    expect(e.metaNow().cursor).toBe(2);
  });
});

describe("reset and the full read (§11.3)", () => {
  /** A BroadcastChannel between one browser's tabs, in memory. */
  function hub() {
    const tabs = new Map<number, (m: unknown) => void>();
    return (tab: number) => ({
      post: (m: unknown) => tabs.forEach((f, other) => other !== tab && f(structuredClone(m))),
      listen: (f: (m: unknown) => void) => {
        tabs.set(tab, f);
        return () => void tabs.delete(tab);
      },
    });
  }
  const heard = () => new Promise((r) => setTimeout(r, 0));

  it("reset from a tab that doesn't sync: the syncing tab wipes and reads it all again; both wait, then both have it", async () => {
    const s = new SyncServer(), a = device(s);
    await a.ready();
    for (let i = 0; i < 3; i++) await a.e.apply("stash", `stash:dmc:${i}`, "stash.step", [{ what: "thread", ref: `dmc:${i}` }, "skein", 1, DMC]);
    await a.e.sync();

    const store = new MemoryStore(), channel = hub();
    let lead = () => {};
    const tab = (n: number, lock: (f: () => void) => void) => {
      let e: SyncEngine | null = null;
      const t = () => s.transport(e!.clientId);
      e = new SyncEngine({ store, kinds: ["stash"], setTimeout: () => null, clearTimeout: () => {}, random: () => 0.5, channel: channel(n), lock,
        transport: { pull: (x, o) => t().pull(x, o), put: (...x) => t().put(...x), del: (...x) => t().del(...x) } });
      return e;
    };
    const leader = tab(0, (f) => (lead = f)), other = tab(1, () => {});
    await Promise.all([leader.ready, other.ready]);
    lead();
    expect(other.status().loading).toEqual({ done: 0, total: null });
    await leader.sync();
    await heard();
    expect([leader.items("stash").size, other.hasKind("stash"), other.items("stash").size]).toEqual([3, true, 3]);
    expect(other.status().loading).toBeNull();

    await other.reset();
    expect([leader.hasKind("stash"), other.hasKind("stash")]).toEqual([false, false]);
    expect(leader.status().loading).toEqual({ done: 0, total: null });
    await leader.sync();
    await heard();
    expect([leader.items("stash").size, other.hasKind("stash"), other.items("stash").size]).toEqual([3, true, 3]);
    expect([leader.status().loading, other.status().loading]).toEqual([null, null]);
    // the cursor read again from 0: nothing left behind in the store
    expect((await store.load()).records).toHaveLength(3);
  });

  it("the full read's progress: rows read of the total, kept page by page", async () => {
    const s = new SyncServer(), a = device(s);
    await a.ready();
    for (let i = 0; i < 3; i++) await a.e.apply("stash", `stash:dmc:${i}`, "stash.step", [{ what: "thread", ref: `dmc:${i}` }, "skein", 1, DMC]);
    await a.e.sync();
    s.page = 1;
    const b = device(s);
    await b.ready();
    const seen: unknown[] = [];
    b.e.onStatus(() => seen.push(b.e.status().loading));
    await b.e.sync();
    expect(seen).toContainEqual({ done: 1, total: 3 });
    expect(seen).toContainEqual({ done: 2, total: 3 });
    expect(b.e.status().loading).toBeNull();
  });
});
