import { describe, expect, it } from "vitest";
import { changeOf } from "@/core/changes/registry";
import { rebase, type Entry, type Item } from "@/core/sync/rebase";
import { SyncServer, type Fate } from "../../../tests/support/syncServer";
import { SyncEngine } from "./engine";
import { MemoryStore, type Write } from "@/core/sync/store";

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

function makeDevice(server: SyncServer, store: MemoryStore, id: number, rand: () => number): Device {
  const d = { store, fate: "ok" as Fate, id } as Device;
  const net = () => (d.fate === "ok" ? (rand() < 0.15 ? (["drop", "lose", "error"] as const)[Math.floor(rand() * 3)]! : "ok") : d.fate);
  const t = () => server.transport(d.engine.clientId, net);
  d.engine = new SyncEngine({ store, kinds: ["stash"], setTimeout: () => null, clearTimeout: () => {}, random: rand,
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
      const out = changeOf(last.change)!.run(rebase(null, batch.slice(0, -1)).view, ...last.args);
      return out !== "nothing" && out.item === null;
    };
    for (const e of removed) if (!this.server.applied.has(e.changeId) && !kept.has(e.changeId) && !e.change.endsWith(".remove") && !neverUp(e) && !endsGone(e)) this.lost.push(`${e.change} ${e.id}`);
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
        await d.engine.apply("stash", id, "stash.order", [of, { skeins: 1 }, 1_000]);
        ordered.set(ref, (ordered.get(ref) ?? 0) + 1);
      }
    } else {
      const r = rand();
      if (r < 0.45) await d.engine.apply("stash", id, "stash.step", [of, "skein", rand() < 0.6 ? 1 : -1, DMC]);
      else if (r < 0.65) await d.engine.apply("stash", id, "stash.step", [of, "metre", rand() < 0.5 ? 1 : -1, DMC]);
      else if (r < 0.8) await d.engine.apply("stash", id, "stash.note", [rand() < 0.5 ? `note ${stepNo}` : ""]);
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

const SEEDS = process.env.FUZZ_SEED ? [Number(process.env.FUZZ_SEED)] : Array.from({ length: 25 }, (_, i) => 1000 + i * 7919);

describe("sync fuzz (I1, I2)", () => {
  it.each(SEEDS)("additions only, seed %i: exact totals, every device agrees", async (seed) => {
    try {
      await run(seed, "add");
    } catch (e) {
      throw new Error(`FUZZ_SEED=${seed}: ${(e as Error).message}`);
    }
  });

  it.each(SEEDS)("any change, seed %i: every device agrees with the server", async (seed) => {
    try {
      await run(seed, "mixed");
    } catch (e) {
      throw new Error(`FUZZ_SEED=${seed}: ${(e as Error).message}`);
    }
  });
});
