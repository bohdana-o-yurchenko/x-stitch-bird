// A cycle that can't store here (a full disk) is a failed try, not the end of syncing (docs/refactor-audit.md C7).
import { expect, it, vi } from "vitest";
import { serializePattern } from "@/core/formats/json/serialize";
import { createPattern } from "@/core/pattern/createPattern";
import { NOT_SYNCED_AFTER } from "@/core/sync/classify";
import { MemoryStore, type Write } from "@/core/sync/store";
import { SyncServer } from "../../../tests/support/syncServer";
import { SyncEngine } from "./engine";

/** A store that refuses the next `fail` writes. */
class FullStore extends MemoryStore {
  fail = 0;
  async write(w: Write) {
    if (this.fail > 0) {
      this.fail--;
      throw new DOMException("full", "QuotaExceededError");
    }
    return super.write(w);
  }
}

async function device(o: { onPatterns?: () => Promise<void> } = {}) {
  const server = new SyncServer(), store = new FullStore(), waits: number[] = [], asked: number[] = [];
  const clock = { now: 1_000_000 };
  const e: SyncEngine = new SyncEngine({ store, kinds: ["stash"], onPatterns: o.onPatterns, now: () => clock.now, setTimeout: (_f, ms) => (waits.push(ms), null), clearTimeout: () => {}, random: () => 0.5, transport: {
    pull: (s, x) => (asked.push(s), t().pull(s, x)), put: (...a) => t().put(...a), del: (...a) => t().del(...a) } });
  const t = () => server.transport(e.clientId);
  await e.ready;
  const add = () => e.apply("stash", "stash:dmc:310", "stash.step", [{ what: "thread", ref: "dmc:310" }, "skein", 1, { brand: "DMC" }]);
  return { e, server, store, clock, waits, asked, add };
}

it("a write that fails in a cycle: no rejection, a try scheduled, “synced” only after the next good one", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const { e, server, store, clock, waits, add } = await device();
  await add();
  store.fail = 1;
  await expect(e.sync()).resolves.toBeUndefined();
  expect(log).toHaveBeenCalled();
  expect(waits.at(-1)).toBe(1000);
  expect(e.status()).toMatchObject({ pending: 1, lastSynced: null });
  clock.now += NOT_SYNCED_AFTER + 1;
  await add(); // (the status is read again)
  expect(e.status().state).toBe("notSynced");
  await e.sync();
  expect(e.status()).toMatchObject({ state: "synced", pending: 0, lastSynced: clock.now });
  expect(server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 2 });
  log.mockRestore();
});

it("a change that can't be stored still rejects: the app says “Not saved”", async () => {
  const { e, store, add } = await device();
  store.fail = 1;
  await expect(add()).rejects.toThrow("full");
  expect(e.pending()).toBe(0);
});

it("a design row that can't be taken in doesn't stop the records: the change goes up, the same page is asked again", async () => {
  const onPatterns = vi.fn(async () => {
    throw new Error("no room");
  });
  const { e, server, asked, waits, add } = await device({ onPatterns });
  server.savePattern({ ...serializePattern(createPattern(10, 10, "Owl")), id: "owl", name: "Owl" });
  await add();
  await e.sync();
  expect(server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 1 });
  // still a failed try, and the cursor stays
  expect(e.status()).toMatchObject({ pending: 0, lastSynced: null });
  expect(waits.at(-1)).toBe(1000);
  await e.sync();
  expect(asked).toEqual([0, 0]);
});
