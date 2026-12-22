// Two devices back online together exchange what each did offline (docs/refactor-audit.md C2).
import { expect, it } from "vitest";
import { MemoryStore } from "@/core/sync/store";
import { SyncServer } from "../../../tests/support/syncServer";
import { SyncEngine } from "./engine";

const DMC = { brand: "DMC" };
function device(server: SyncServer, delay = 0) {
  const e: SyncEngine = new SyncEngine({ store: new MemoryStore(), kinds: ["stash"], setTimeout: () => null, clearTimeout: () => {}, transport: {
    pull: async (s, o) => (await new Promise((r) => setTimeout(r, delay)), t().pull(s, o)), put: async (...a) => (await new Promise((r) => setTimeout(r, delay)), t().put(...a)), del: (...a) => t().del(...a) } });
  const t = () => server.transport(e.clientId, () => "ok");
  return e;
}
const has = (e: SyncEngine) => [...e.items("stash").keys()].sort();
async function pair(delayA: number, delayB: number) {
  const server = new SyncServer(), a = device(server, delayA), b = device(server, delayB);
  await a.ready;
  await b.ready;
  await a.apply("stash", "stash:dmc:310", "stash.step", [{ what: "thread", ref: "dmc:310" }, "skein", 1, DMC]);
  await b.apply("stash", "stash:dmc:321", "stash.step", [{ what: "thread", ref: "dmc:321" }, "skein", 1, DMC]);
  await Promise.all([a.sync(), b.sync()]);
  return { a, b };
}
const BOTH = ["stash:dmc:310", "stash:dmc:321"];

it("at the same pace: one cycle is enough", async () => {
  const { a, b } = await pair(5, 5);
  expect([has(a), has(b)]).toEqual([BOTH, BOTH]);
});

it("one slower: the quick one has the other's change after its next look", async () => {
  const { a, b } = await pair(0, 20);
  expect(has(b)).toEqual(BOTH);
  await a.sync();
  expect(has(a)).toEqual(BOTH);
});
