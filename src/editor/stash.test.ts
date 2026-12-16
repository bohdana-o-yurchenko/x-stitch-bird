import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryStore } from "@/core/sync/store";
import type { StashItem } from "@/core/stash/stash";
import { SyncServer, type Fate } from "../../tests/support/syncServer";

/*
 * The stash on the records engine (B68 step B): a change is kept here at once and synced behind; a failed send is
 * never dropped (what step 0c promised, now by the outbox); each account has its own copy.
 */

const { accountSync } = await import("./sync/account");
const { stashStore } = await import("./stash");

const server = new SyncServer();
const stores = new Map<string, MemoryStore>();
let fate: Fate = "ok";
accountSync.useFactory(async (who) => {
  const user = who ?? "guest";
  if (!stores.has(user)) stores.set(user, new MemoryStore());
  return { store: stores.get(user)!, transport: { pull: (s, o) => server.transport(accountSync.get().engine?.clientId ?? "", () => fate).pull(s, o), put: (...a) => server.transport(accountSync.get().engine!.clientId, () => fate).put(...a), del: (...a) => server.transport(accountSync.get().engine!.clientId, () => fate).del(...a) } };
});

const t = (ref: string, skeins: number): StashItem => ({ id: `stash:${ref}`, what: "thread", ref, skeins, metres: 0 });
const of = (ref: string) => ({ what: "thread", ref });
const settle = async () => {
  for (let i = 0; i < 3; i++) await accountSync.get().engine?.sync();
};

async function signIn(user: string) {
  const seen = vi.fn();
  const off = stashStore.subscribe(seen);
  stashStore.load(user);
  await vi.waitFor(() => expect(accountSync.get().engine).not.toBeNull());
  await accountSync.get().engine!.ready;
  await settle();
  await vi.waitFor(() => expect(stashStore.get().items).not.toBeNull());
  return off;
}

afterEach(() => {
  fate = "ok";
});

describe("the stash on the records engine", () => {
  it("signed in: the account's stash; a step shown at once, then on the account", async () => {
    const off = await signIn("u1");
    await stashStore.apply("stash.step", "stash:dmc:310", [of("dmc:310"), "skein", 2, { brand: "DMC" }]);
    expect(stashStore.get().items?.get("stash:dmc:310")).toMatchObject({ skeins: 2 });
    await settle();
    expect(server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 2 });
    off();
  });

  it("offline: the change is kept and goes up once back — never dropped (0c, now by the outbox)", async () => {
    const off = await signIn("u1");
    fate = "drop";
    stashStore.put(t("dmc:321", 4));
    await vi.waitFor(() => expect(stashStore.get().items?.get("stash:dmc:321")).toMatchObject({ skeins: 4 }));
    await settle();
    expect(server.items("stash").has("stash:dmc:321")).toBe(false);
    expect(accountSync.get().engine!.pending()).toBe(1);
    fate = "ok";
    accountSync.get().engine!.wake();
    await settle();
    expect(server.items("stash").get("stash:dmc:321")).toMatchObject({ skeins: 4 });
    off();
  });

  it("many at once (an order, Undo): written together; removed ones go", async () => {
    const off = await signIn("u1");
    expect(await stashStore.change([t("dmc:1", 1), t("dmc:2", 2)], ["stash:dmc:310"])).toBe(true);
    await settle();
    expect([...server.items("stash").keys()].sort()).toEqual(["stash:dmc:1", "stash:dmc:2", "stash:dmc:321"]);
    off();
  });

  it("another account: its own copy, nothing of the last one's", async () => {
    const off = await signIn("u1");
    off();
    const off2 = await signIn("u2");
    // (the test server is one account: u2 pulls the same records — but from its own local copy, read anew)
    expect(stores.get("u2")).not.toBe(stores.get("u1"));
    expect(accountSync.get().user).toBe("u2");
    off2();
    stashStore.load(null);
    await vi.waitFor(() => expect(stashStore.get().items).toBeNull());
  });
});
