// One item the server keeps failing on doesn't hold back the others (docs/refactor-audit.md C4).
import { expect, it } from "vitest";
import type { ItemKindId } from "@/core/items/items";
import { MAX_SAME_FAILURE, type Answer } from "@/core/sync/classify";
import { MemoryStore } from "@/core/sync/store";
import { SyncServer } from "../../../tests/support/syncServer";
import { SyncEngine } from "./engine";

const DOWN: Answer = { status: 500, body: { error: "down" } };
const BAD = "stash:dmc:310", B = "stash:dmc:321", C = "stash:dmc:666";

/** A device whose pushes are answered by `answer` (nothing: by the server); `asked`: the items sent, in order. */
async function device(answer: (id: string) => Answer | null, kinds: ItemKindId[] = ["stash"]) {
  const server = new SyncServer(), asked: string[] = [], waits: number[] = [];
  const push = (id: string, go: () => Promise<Answer>) => (asked.push(id), Promise.resolve(answer(id) ?? go()));
  const e: SyncEngine = new SyncEngine({ store: new MemoryStore(), kinds, setTimeout: (_f, ms) => (waits.push(ms), null), clearTimeout: () => {}, random: () => 0.5, transport: {
    pull: (s, o) => t().pull(s, o), put: (k, id, ...a) => push(id, () => t().put(k, id, ...a)), del: (k, id, ...a) => push(id, () => t().del(k, id, ...a)) } });
  const t = () => server.transport(e.clientId);
  await e.ready;
  const add = (id: string) => e.apply("stash", id, "stash.step", [{ what: "thread", ref: id.slice("stash:".length) }, "skein", 1, { brand: "DMC" }]);
  return { e, server, asked, waits, add };
}

it("(a) one item always answers 500: the others go up in the same cycle, and the cycle still counts as failed", async () => {
  const { e, server, waits, add } = await device((id) => (id === BAD ? DOWN : null));
  for (const id of [BAD, B, C]) await add(id);
  await e.sync();
  expect([...server.items("stash").keys()].sort()).toEqual([B, C]);
  expect(e.status()).toMatchObject({ pending: 1, problems: 0, lastSynced: null });
  // tried again after the usual wait
  expect(waits.at(-1)).toBe(1000);
});

it("(b) it keeps failing while others go up: set aside in Problems, nothing waits", async () => {
  const { e, server, add } = await device((id) => (id === BAD ? DOWN : null));
  await add(BAD);
  for (let i = 1; i <= MAX_SAME_FAILURE; i++) {
    expect(e.problems()).toEqual([]);
    await add(B);
    await e.sync();
  }
  expect(e.problems()).toMatchObject([{ error: "repeated", entry: { kind: "stash", id: BAD, change: "stash.step" } }]);
  expect(e.pending()).toBe(0);
  expect(e.get("stash", BAD)).toBeNull();
  expect(server.items("stash").get(B)).toMatchObject({ skeins: MAX_SAME_FAILURE });
});

it("(c) everything answers 500: nothing is set aside, however many cycles; back up, it all goes", async () => {
  let down = true;
  const { e, server, add } = await device(() => (down ? DOWN : null));
  for (const id of [BAD, B, C]) await add(id);
  for (let i = 0; i < MAX_SAME_FAILURE * 4; i++) await e.sync();
  expect(e.status()).toMatchObject({ pending: 3, problems: 0 });
  down = false;
  await e.sync();
  expect(e.status()).toMatchObject({ pending: 0, problems: 0, state: "synced" });
  expect(server.items("stash").size).toBe(3);
});

it.each(["offline", "timeout"] as const)("(d) a request that never got through (%s) ends the cycle at once", async (thrown) => {
  const { e, asked, add } = await device((id) => (id === BAD ? { thrown } : null));
  for (const id of [BAD, B, C]) await add(id);
  for (let i = 0; i < 4; i++) await e.sync();
  expect(asked).toEqual([BAD, BAD, BAD, BAD]);
  expect(e.status()).toMatchObject({ pending: 3, problems: 0 });
});

it("a project that failed: its days wait for it in that cycle, another project's go up", async () => {
  const P = "project:aaaa1111", Q = "project:bbbb2222", day = (p: string) => `progress:${p.slice("project:".length)}:2026-12-01`;
  let down = true;
  const { e, asked, add } = await device((id) => (down && id === P ? DOWN : null), ["stash", "project", "progress"]);
  for (const p of [P, Q]) {
    await e.apply("project", p, "project.put", [{ id: p, name: "P", status: "wish", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, created: 1 }]);
    await e.apply("progress", day(p), "progress.put", [{ id: day(p), project: p, day: "2026-12-01", stitches: 5 }]);
  }
  await add(B);
  await e.sync();
  expect(asked).toEqual([P, Q, day(Q), B]);
  down = false;
  await e.sync();
  expect(asked.slice(4)).toEqual([P, day(P)]);
  expect(e.pending()).toBe(0);
});
