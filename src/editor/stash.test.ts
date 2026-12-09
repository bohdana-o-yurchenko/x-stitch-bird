import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { StashItem } from "@/core/stash/stash";

/* Step 0c (B68 §8, §16.2): a stash save that fails is never dropped — it's sent again, whole, until it's saved. */

const server = vi.hoisted(() => ({
  ok: true,
  saved: [] as unknown[],
  removed: [] as string[],
  list: async (): Promise<unknown[] | null> => [],
}));
vi.mock("@/persistence", () => ({
  account: { signedIn: true },
  accountItems: () => ({
    list: () => server.list(),
    save: async (item: unknown) => (server.ok ? (server.saved.push(item), true) : false),
    remove: async (id: string) => (server.ok ? (server.removed.push(id), true) : false),
    change: async () => server.ok,
  }),
}));

const { stashStore, TELL_AFTER } = await import("./stash");
const thread = (ref: string, skeins: number): StashItem => ({ id: `stash:${ref}`, what: "thread", ref, skeins, metres: 0 });
let n = 0;

async function signIn() {
  stashStore.load(`u${++n}`);
  await vi.waitFor(() => expect(stashStore.get().items).not.toBeNull());
}

describe("stash saves are retried, not dropped (step 0c)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    server.ok = true;
    server.saved = [];
    server.removed = [];
  });
  afterEach(() => vi.useRealTimers());

  it("two quick changes of one colour are one save, with the last state", async () => {
    await signIn();
    stashStore.put(thread("dmc:310", 1));
    stashStore.put(thread("dmc:310", 2));
    await vi.advanceTimersByTimeAsync(500);
    expect(server.saved).toEqual([thread("dmc:310", 2)]);
    expect(stashStore.pendingCount()).toBe(0);
  });

  it("a failed save stays pending and is sent again — whole, as it is by then", async () => {
    await signIn();
    server.ok = false;
    stashStore.put(thread("dmc:310", 1));
    await vi.advanceTimersByTimeAsync(500);
    expect(stashStore.pendingCount()).toBe(1);
    stashStore.put(thread("dmc:310", 3));
    server.ok = true;
    await vi.advanceTimersByTimeAsync(2_000);
    expect(server.saved).toEqual([thread("dmc:310", 3)]);
    expect(stashStore.pendingCount()).toBe(0);
  });

  it(`fails ${TELL_AFTER} times: still queued, "not saved" said; then it goes through and the word goes`, async () => {
    await signIn();
    server.ok = false;
    stashStore.put(thread("anchor:403", 2));
    stashStore.remove("stash:nothing"); // not there: nothing to do
    await vi.advanceTimersByTimeAsync(500);
    for (let i = 1; i < TELL_AFTER; i++) await vi.advanceTimersByTimeAsync(70_000);
    expect(stashStore.get().notSaved).toBe(true);
    expect(stashStore.pendingCount()).toBe(1);
    expect(stashStore.get().items?.get("stash:anchor:403")).toEqual(thread("anchor:403", 2));
    server.ok = true;
    await vi.advanceTimersByTimeAsync(70_000);
    expect(server.saved).toEqual([thread("anchor:403", 2)]);
    expect(stashStore.get().notSaved).toBe(false);
    expect(stashStore.pendingCount()).toBe(0);
  });

  it("a removal that fails is retried as a removal", async () => {
    server.list = async () => [thread("dmc:1", 1)];
    await signIn();
    server.ok = false;
    stashStore.remove("stash:dmc:1");
    await vi.advanceTimersByTimeAsync(10);
    server.ok = true;
    stashStore.retryNow();
    await vi.advanceTimersByTimeAsync(10);
    expect(server.removed).toEqual(["stash:dmc:1"]);
    server.list = async () => [];
  });

  it("another account: what was pending for the last one is forgotten, not sent as theirs", async () => {
    await signIn();
    server.ok = false;
    stashStore.put(thread("dmc:2", 1));
    await vi.advanceTimersByTimeAsync(500);
    await signIn();
    expect(stashStore.pendingCount()).toBe(0);
    server.ok = true;
    await vi.advanceTimersByTimeAsync(120_000);
    expect(server.saved).toEqual([]);
  });
});
