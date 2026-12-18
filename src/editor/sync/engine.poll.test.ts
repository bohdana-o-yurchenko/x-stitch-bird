import { describe, expect, it, vi } from "vitest";
import type { ItemKindId } from "@/core/items/items";
import { MemoryStore } from "@/core/sync/store";
import { SyncServer, type Fate } from "../../../tests/support/syncServer";
import { SyncEngine } from "./engine";

/*
 * The regular look for other devices' changes (§7.7): two windows side by side — another browser, the app — never come
 * back into view, so without it one heard of the other's change only with its own next change.
 */

const of = { what: "thread", ref: "dmc:310" };
const ID = "stash:dmc:310";

/** An engine whose timers wait in `due` until run by hand. */
function device(server: SyncServer, o: { fate?: () => Fate; online?: () => boolean } = {}) {
  const due: (() => void)[] = [];
  let clientId = "";
  const t = () => server.transport(clientId, o.fate);
  const e = new SyncEngine({
    store: new MemoryStore(), kinds: ["stash"] as ItemKindId[], random: () => 0.5, online: o.online,
    transport: { pull: (...a) => t().pull(...a), put: (...a) => t().put(...a), del: (...a) => t().del(...a) },
    setTimeout: (f) => (due.push(f), due.length), clearTimeout: () => {},
  });
  return {
    e, due,
    async ready() {
      await e.ready;
      clientId = e.clientId;
    },
    /** Runs what's due, until no cycle runs or is due. */
    async run() {
      while (due.length) {
        due.splice(0).forEach((f) => f());
        // (the cycle starts a tick later)
        await new Promise((r) => setTimeout(r, 10));
        await vi.waitFor(() => expect(e.status().state).not.toBe("syncing"));
      }
    },
  };
}

const skeins = (e: SyncEngine) => (e.get("stash", ID) as { skeins?: number } | null)?.skeins ?? 0;

describe("the regular look for other devices' changes", () => {
  it("brings a change made on another device, with no change and no return to view here", async () => {
    const s = new SyncServer();
    const a = device(s), b = device(s);
    await a.ready();
    await b.ready();
    await b.run();
    await a.e.apply("stash", ID, "stash.step", [of, "skein", 1, { brand: "DMC" }]);
    await a.run();
    expect(skeins(b.e)).toBe(0);
    b.e.poll();
    expect(b.due).toHaveLength(1);
    await b.run();
    expect(skeins(b.e)).toBe(1);
  });

  it("never cuts a back-off short: after a failure it waits for its own retry (or a wake)", async () => {
    const s = new SyncServer();
    let fate: Fate = "drop";
    const a = device(s, { fate: () => fate });
    await a.ready();
    // (its retry is due later: put aside, as if it were waiting)
    await a.e.sync();
    a.due.length = 0;
    a.e.poll();
    expect(a.due).toHaveLength(0);
    fate = "ok";
    a.e.wake();
    await a.run();
    expect(a.e.status().state).toBe("synced");
  });

  it("nothing while the browser says offline, nor when a cycle is already due", async () => {
    const s = new SyncServer();
    let online = true;
    const a = device(s, { online: () => online });
    await a.ready();
    await a.run();
    online = false;
    a.e.poll();
    expect(a.due).toHaveLength(0);
    online = true;
    a.e.poll();
    a.e.poll();
    expect(a.due).toHaveLength(1);
  });
});
