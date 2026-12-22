import { describe, expect, it } from "vitest";
import { changeOf } from "@/core/changes/registry";
import { rebase, type Entry, type Item } from "@/core/sync/rebase";
import { SyncServer, type Fate } from "../../../tests/support/syncServer";
import { SyncEngine } from "./engine";
import { MemoryStore, type Write } from "@/core/sync/store";
import type { ItemKindId } from "@/core/items/items";
import { progressId } from "@/core/projects/progress";

/*
 * I1 and I2 (B68 §16.1), seeded: changes on 2–3 simulated devices, random network failures (dropped, 500, the answer
 * lost) and reloads. At the end every device sees what the server has; with additions only, the totals are exact —
 * nothing lost, nothing applied twice. After every step, on every device: view = rebase(server, entries), and no
 * entries ⇔ no view. Fixed seeds here; a failure prints its seed (FUZZ_SEED=<n> to rerun one).
 */

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

interface Device { store: MemoryStore; engine: SyncEngine; fate: Fate; id: number }

function makeDevice(server: SyncServer, store: MemoryStore, id: number, rand: () => number, kinds: ItemKindId[] = ["stash"]): Device {
  const d = { store, fate: "ok" as Fate, id } as Device;
  const net = () => (d.fate === "ok" ? (rand() < 0.15 ? (["drop", "lose", "error"] as const)[Math.floor(rand() * 3)]! : "ok") : d.fate);
  const t = () => server.transport(d.engine.clientId, net);
  d.engine = new SyncEngine({ store, kinds, setTimeout: () => null, clearTimeout: () => {}, random: rand,
    transport: { pull: (s, o) => t().pull(s, o), put: (...a) => t().put(...a), del: (...a) => t().del(...a) } });
  return d;
}

async function invariantI2(d: Device) {
  const { records, outbox } = await d.store.load();
  for (const r of records) {
    const entries = outbox.filter((e) => e.kind === r.kind && e.id === r.id);
    if (!entries.length) expect(r.view, `no entries, no view (${r.id})`).toBeUndefined();
    else expect(r.view, `view = rebase(server, entries) (${r.id})`).toEqual(rebase(r.server, entries).view);
  }
}

/*
 * B69 H2: an entry leaves the outbox only when the account has it, it's in Problems, or nothing is lost by it — a
 * removal (the item is gone either way) or an item made and removed here before it ever went up.
 */
class WatchedStore extends MemoryStore {
  private had = new Map<number, Entry>();
  lost: string[] = [];
  server!: SyncServer;
  override async write(w: Write) {
    const removed = (w.removeEntries ?? []).flatMap((k) => (this.had.has(k) ? [this.had.get(k)!] : []));
    await super.write(w);
    const kept = new Set((await this.problems()).flatMap((p) => [p.entry, ...(p.dropped ?? [])]).map((e) => e.changeId));
    const neverUp = (e: Entry) => (w.put ?? []).some((r) => r.kind === e.kind && r.id === e.id && r.rev === 0 && !r.server);
    // …or what went up (or would) ends with the item taken away, and it's gone already: what was meant is so
    const endsGone = (e: Entry) => {
      const batch = removed.filter((x) => x.kind === e.kind && x.id === e.id), last = batch[batch.length - 1]!;
      // (removed here after being changed here: the removal is what was meant)
      if (last.change.endsWith(".remove")) return true;
      const out = changeOf(last.change)!.run(rebase(null, batch.slice(0, -1)).view, ...last.args);
      return out !== "nothing" && out.item === null;
    };
    // …or it found nothing to do on the account's copy (a tick on an item another device took out): nothing is lost by it
    const nothingToDo = (e: Entry) => {
      const row = this.server.rows.get(`${e.kind}/${e.id}`);
      return changeOf(e.change)!.run((row && !row.deleted ? row.data : null) as never, ...e.args) === "nothing";
    };
    for (const e of removed) if (!this.server.applied.has(e.changeId) && !kept.has(e.changeId) && !e.change.endsWith(".remove") && !neverUp(e) && !endsGone(e) && !nothingToDo(e)) this.lost.push(`${e.change} ${e.id}`);
    for (const e of w.addEntries ?? []) this.had.set(e.key!, e);
  }
}

const COLOURS = ["dmc:310", "dmc:321", "dmc:666", "anchor:403"];
const DMC = { brand: "DMC" };

async function settle(server: SyncServer, devices: Device[]) {
  for (const d of devices) {
    d.fate = "ok";
    d.engine.wake();
  }
  for (let round = 0; round < 6; round++) for (const d of devices) await d.engine.sync().catch(() => {});
}

async function run(seed: number, mode: "add" | "mixed") {
  const rand = rng(seed), server = new SyncServer(), n = 2 + Math.floor(rand() * 2);
  const devices = Array.from({ length: n }, (_, i) => makeDevice(server, Object.assign(new WatchedStore(), { server }), i, rand));
  for (const d of devices) await d.engine.ready;
  const added = new Map<string, number>(), ordered = new Map<string, number>();
  for (let stepNo = 0; stepNo < 120; stepNo++) {
    const d = devices[Math.floor(rand() * n)]!, roll = rand(), ref = COLOURS[Math.floor(rand() * COLOURS.length)]!, id = `stash:${ref}`, of = { what: "thread", ref };
    if (roll < 0.1) d.fate = d.fate === "ok" ? "drop" : "ok"; // goes offline, or back
    else if (roll < 0.15) {
      // a reload: memory lost, the local database kept
      d.engine.close();
      const again = makeDevice(server, d.store, d.id, rand);
      again.fate = d.fate;
      devices[devices.indexOf(d)] = again;
      await again.engine.ready;
    } else if (roll < 0.45) await d.engine.sync().catch(() => {});
    else if (mode === "add") {
      if (rand() < 0.7) {
        const k = 1 + Math.floor(rand() * 2);
        await d.engine.apply("stash", id, "stash.step", [of, "skein", k, DMC]);
        added.set(ref, (added.get(ref) ?? 0) + k);
      } else {
        await d.engine.apply("stash", id, "stash.order", [of, { skeins: 1 }]);
        ordered.set(ref, (ordered.get(ref) ?? 0) + 1);
      }
    } else {
      const r = rand();
      if (r < 0.45) await d.engine.apply("stash", id, "stash.step", [of, "skein", rand() < 0.6 ? 1 : -1, DMC]);
      else if (r < 0.65) await d.engine.apply("stash", id, "stash.step", [of, "metre", rand() < 0.5 ? 1 : -1, DMC]);
      else if (r < 0.8) await d.engine.apply("stash", id, "stash.patch", [{ metres: { set: Math.floor(rand() * 5) } }]);
      else if (r < 0.9) await d.engine.apply("stash", id, "stash.remove", []);
      else await d.engine.apply("stash", id, "stash.put", [{ id, what: "thread", ref, skeins: Math.floor(rand() * 4), metres: 0 }]);
    }
    for (const x of devices) await invariantI2(x);
  }
  await settle(server, devices);
  const truth = server.items("stash");
  for (const d of devices) {
    expect(d.engine.pending(), `device ${d.id}: nothing left waiting`).toBe(0);
    expect(d.engine.items("stash"), `device ${d.id} sees what the server has`).toEqual(truth);
    await invariantI2(d);
    expect((d.store as WatchedStore).lost, `device ${d.id}: every dropped change is in Problems`).toEqual([]);
  }
  if (mode === "add") {
    for (const ref of COLOURS) {
      const item = truth.get(`stash:${ref}`) as (Item & { skeins: number; ordered?: { skeins: number } }) | undefined;
      expect(item?.skeins ?? 0, `${ref}: every skein added counts once`).toBe(added.get(ref) ?? 0);
      expect(item?.ordered?.skeins ?? 0, `${ref}: every order counts once`).toBe(ordered.get(ref) ?? 0);
    }
    for (const d of devices) expect(d.engine.problems().filter((p) => !p.notice)).toEqual([]);
  }
}

/*
 * premobile P1: a project's checklist on 2–3 devices — adds, ticks, orders and removals (each device removes only what it
 * added) through failures and reloads. At the end every device agrees with the server, and every item added and not
 * removed is there (two devices' items never lose each other).
 */
async function runChecklist(seed: number) {
  const rand = rng(seed), server = new SyncServer(), n = 2 + Math.floor(rand() * 2), P = "project:aaaa1111";
  const make = (store: MemoryStore, id: number) => makeDevice(server, store, id, rand, ["project"]);
  const devices = Array.from({ length: n }, (_, i) => make(Object.assign(new WatchedStore(), { server }), i));
  for (const d of devices) await d.engine.ready;
  await devices[0]!.engine.apply("project", P, "project.put", [{ id: P, name: "P", status: "wish", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, created: 1 }]);
  await settle(server, devices);
  const added = new Map<string, number>(), removed = new Set<string>();
  let counter = 0;
  for (let stepNo = 0; stepNo < 120; stepNo++) {
    const d = devices[Math.floor(rand() * n)]!, roll = rand();
    if (roll < 0.1) d.fate = d.fate === "ok" ? "drop" : "ok";
    else if (roll < 0.15) {
      d.engine.close();
      const again = make(d.store, d.id);
      again.fate = d.fate;
      devices[devices.indexOf(d)] = again;
      await again.engine.ready;
    } else if (roll < 0.4) await d.engine.sync().catch(() => {});
    else {
      const mine = [...added].filter(([id, by]) => by === d.id && !removed.has(id)).map(([id]) => id), any = [...added.keys()], r = rand();
      if (r < 0.45 || !any.length) {
        const id = `chk:${String(++counter).padStart(8, "0")}`;
        added.set(id, d.id);
        await d.engine.apply("project", P, "project.checklistAdd", [{ id, text: `item ${counter}` }]);
      } else if (r < 0.8) await d.engine.apply("project", P, "project.checklistSet", [any[Math.floor(rand() * any.length)]!, rand() < 0.5 ? { done: rand() < 0.7 } : { ordered: true }]);
      else if (mine.length) {
        const id = mine[Math.floor(rand() * mine.length)]!;
        removed.add(id);
        await d.engine.apply("project", P, "project.checklistRemove", [id]);
      }
    }
    for (const x of devices) await invariantI2(x);
  }
  await settle(server, devices);
  const truth = server.items("project");
  for (const d of devices) {
    expect(d.engine.pending(), `device ${d.id}: nothing left waiting`).toBe(0);
    expect(d.engine.items("project"), `device ${d.id} sees what the server has`).toEqual(truth);
    expect((d.store as WatchedStore).lost, `device ${d.id}: every dropped change is in Problems`).toEqual([]);
  }
  const have = ((truth.get(P) as { checklist?: { id: string }[] } | undefined)?.checklist ?? []).map((i) => i.id).sort();
  expect(have, "every item added and not removed is there, and nothing else").toEqual([...added.keys()].filter((id) => !removed.has(id)).sort());
}

const SEEDS = process.env.FUZZ_SEED ? [Number(process.env.FUZZ_SEED)] : Array.from({ length: 25 }, (_, i) => 1000 + i * 7919);

describe("sync fuzz (I1, I2)", () => {
  it.each(SEEDS)("additions only, seed %i: exact totals, every device agrees", async (seed) => {
    try {
      await run(seed, "add");
    } catch (e) {
      throw new Error(`FUZZ_SEED=${seed}: ${(e as Error).message}`);
    }
  });

  // seeds that lost a change once (refactor-audit C3): kept beside the fixed ones
  it.each(process.env.FUZZ_SEED ? SEEDS : [...SEEDS, 262327, 1204688, 1735261, 1782775, 3121086])("any change, seed %i: every device agrees with the server", async (seed) => {
    try {
      await run(seed, "mixed");
    } catch (e) {
      throw new Error(`FUZZ_SEED=${seed}: ${(e as Error).message}`);
    }
  });
});

/*
 * B69 M7: the other kinds — projects edited (`patch`) and removed with their progress days, wants — and two tabs of
 * one browser sharing its database, the one that syncs changing.
 */
const KINDS = ["stash", "project", "progress", "want", "note"] as const;
const PROJECTS = ["project:aaaa1111", "project:bbbb2222"];
const DAYS = ["2026-12-01", "2026-12-02"];

type Change = { kind: ItemKindId; id: string; change: string; args: unknown[] };

function anyChange(rand: () => number, stepNo: number): Change[] {
  const pick = <T>(list: readonly T[]) => list[Math.floor(rand() * list.length)]!;
  const what = pick(KINDS), r = rand();
  if (what === "stash") {
    const ref = pick(COLOURS), id = `stash:${ref}`;
    return [r < 0.7 ? { kind: "stash", id, change: "stash.step", args: [{ what: "thread", ref }, "skein", r < 0.45 ? 1 : -1, DMC] } : { kind: "stash", id, change: "stash.patch", args: [{ metres: { set: stepNo % 5 } }] }];
  }
  if (what === "note") {
    const ref = pick(COLOURS), id = `note:${ref}`;
    return [r < 0.7 ? { kind: "note", id, change: "note.put", args: [{ id, what: "thread", ref, text: `note ${stepNo}` }] } : { kind: "note", id, change: "note.remove", args: [] }];
  }
  if (what === "want") {
    const ref = pick(COLOURS), id = `want:${ref}`;
    if (r < 0.4) return [{ kind: "want", id, change: "want.put", args: [{ id, what: "thread", ref, unit: "skeins", n: 1 + Math.floor(rand() * 5), at: 1 }] }];
    return [r < 0.8 ? { kind: "want", id, change: "want.patch", args: [{ n: { set: 1 + Math.floor(rand() * 9) } }] } : { kind: "want", id, change: "want.remove", args: [] }];
  }
  const project = pick(PROJECTS), day = pick(DAYS), dayId = progressId(project, day);
  if (what === "progress") {
    if (r < 0.5) return [{ kind: "progress", id: dayId, change: "progress.put", args: [{ id: dayId, project, day, stitches: 1 + stepNo }] }];
    return [r < 0.8 ? { kind: "progress", id: dayId, change: "progress.patch", args: [{ stitches: { set: stepNo } }] } : { kind: "progress", id: dayId, change: "progress.remove", args: [] }];
  }
  if (r < 0.2) {
    const id = `chk:${pick(["aaaaaaaa", "bbbbbbbb", "cccccccc"])}`, q = rand();
    if (q < 0.4) return [{ kind: "project", id: project, change: "project.checklistAdd", args: [{ id, text: `item ${stepNo}` }] }];
    if (q < 0.8) return [{ kind: "project", id: project, change: "project.checklistSet", args: [id, rand() < 0.5 ? { done: rand() < 0.7 } : { ordered: rand() < 0.7, text: `t${stepNo}` }] }];
    return [{ kind: "project", id: project, change: "project.checklistRemove", args: [id] }];
  }
  if (r < 0.35) return [{ kind: "project", id: project, change: "project.put", args: [{ id: project, name: `P${stepNo}`, status: "wish", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, created: 1 }] }];
  if (r < 0.85) return [{ kind: "project", id: project, change: "project.patch", args: [rand() < 0.5 ? { name: { set: `N${stepNo}` } } : { extra: { map: { [pick(COLOURS)]: rand() < 0.5 ? 2 : null } } }] }];
  // a project removed, its days with it — as the app does
  return [{ kind: "project", id: project, change: "project.remove", args: [] }, ...DAYS.map((d): Change => ({ kind: "progress", id: progressId(project, d), change: "progress.remove", args: [] }))];
}

/** A BroadcastChannel between the tabs of one browser, in memory. */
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
/** What the tabs told each other is read. */
const heard = () => new Promise((r) => setTimeout(r, 0));

async function runKinds(seed: number, tabs: boolean) {
  const rand = rng(seed), server = new SyncServer();
  const browsers = Array.from({ length: 2 }, () => ({ store: Object.assign(new WatchedStore(), { server }), channel: hub(), fate: "ok" as Fate, open: [] as { engine: SyncEngine; lead: () => void; tab: number }[] }));
  let tabNo = 0;
  const openTab = async (b: (typeof browsers)[number]) => {
    let lead = () => {};
    const tab = tabNo++;
    const net = () => (b.fate === "ok" ? (rand() < 0.15 ? (["drop", "lose", "error"] as const)[Math.floor(rand() * 3)]! : "ok") : b.fate);
    let engine: SyncEngine | null = null;
    const t = () => server.transport(engine!.clientId, net);
    engine = new SyncEngine({ store: b.store, kinds: KINDS, setTimeout: () => null, clearTimeout: () => {}, random: rand, channel: b.channel(tab), lock: (f) => (lead = f),
      transport: { pull: (s, o) => t().pull(s, o), put: (...a) => t().put(...a), del: (...a) => t().del(...a) } });
    await engine.ready;
    b.open.push({ engine, lead: () => lead(), tab });
  };
  for (const b of browsers) {
    await openTab(b);
    if (tabs) await openTab(b);
    b.open[0]!.lead();
  }
  for (let stepNo = 0; stepNo < 150; stepNo++) {
    const b = browsers[Math.floor(rand() * browsers.length)]!, tab = b.open[Math.floor(rand() * b.open.length)]!, roll = rand();
    if (roll < 0.1) b.fate = b.fate === "ok" ? "drop" : "ok";
    else if (roll < 0.17) {
      // a tab closed and another opened: when it was the one syncing, another takes over
      const gone = b.open.splice(Math.floor(rand() * b.open.length), 1)[0]!;
      gone.engine.close();
      await openTab(b);
      // the lock goes to the oldest tab still open
      b.open[0]!.lead();
    } else if (roll < 0.45) await b.open[0]!.engine.sync().catch(() => {});
    else for (const c of anyChange(rand, stepNo)) await tab.engine.apply(c.kind, c.id, c.change, c.args);
    await heard();
    await invariantI2({ store: b.store } as unknown as Device);
  }
  for (const b of browsers) {
    b.fate = "ok";
    b.open[0]!.engine.wake();
  }
  for (let round = 0; round < 8; round++)
    for (const b of browsers) {
      await b.open[0]!.engine.sync().catch(() => {});
      await heard();
    }
  for (const [i, b] of browsers.entries()) {
    expect(b.store.lost, `browser ${i}: every dropped change is in Problems`).toEqual([]);
    expect(await b.store.outbox(), `browser ${i}: nothing left waiting`).toEqual([]);
    for (const [n, tab] of b.open.entries())
      for (const kind of KINDS) expect(tab.engine.items(kind), `browser ${i}, tab ${n}, ${kind}`).toEqual(server.items(kind));
    expect(b.open[0]!.engine.problems().filter((p) => !p.notice)).toEqual([]);
  }
}

describe("sync fuzz, a project's checklist (premobile P1)", () => {
  it.each(SEEDS)("adds, ticks and removals on two or three devices, seed %i", async (seed) => {
    try {
      await runChecklist(seed);
    } catch (e) {
      throw new Error(`FUZZ_SEED=${seed}: ${(e as Error).message}`);
    }
  });
});

describe("sync fuzz, every shape of change (B69 M7)", () => {
  it.each(SEEDS)("projects, days, wants and the stash on two devices, seed %i", async (seed) => {
    try {
      await runKinds(seed, false);
    } catch (e) {
      throw new Error(`FUZZ_SEED=${seed}: ${(e as Error).message}`);
    }
  });

  it.each(SEEDS)("two tabs of each browser sharing its database, seed %i", async (seed) => {
    try {
      await runKinds(seed, true);
    } catch (e) {
      throw new Error(`FUZZ_SEED=${seed}: ${(e as Error).message}`);
    }
  });
});
