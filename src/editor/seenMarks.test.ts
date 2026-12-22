import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TipState } from "@/core/tips/tips";

/*
 * What was shown once (the guide, the feature tips, the queue's card, What's new) is remembered in the account too, as
 * extra ids of the `tips` record (docs/refactor-audit.md C5): seen on one device, it doesn't come again on the next.
 */

const data = new Map<string, string>();
let blocked = false;
const refuse = () => {
  if (blocked) throw new Error("blocked");
};
vi.stubGlobal("localStorage", {
  getItem: (k: string) => (refuse(), data.get(k) ?? null),
  setItem: (k: string, v: string) => (refuse(), void data.set(k, v)),
  removeItem: (k: string) => void data.delete(k),
  get length() { return data.size; },
  key: (i: number) => [...data.keys()][i] ?? null,
});

const { memoryServer, memoryStores } = await import("../../tests/support/memoryAccount");
const { accountSync } = await import("./sync/account");
const { markId, seenMarks } = await import("./seenMarks");

const state = (shown: Record<string, number>): TipState => ({ v: 1, since: "2025-12-01", day: null, off: false, offAt: 0, shown, used: {} });
const account = () => memoryServer.items("tips").get("tips") as unknown as TipState | undefined;
const seed = (shown: Record<string, number>) => void memoryServer.push("tips", "tips", { id: "tips", ...state(shown) } as never, 0, ["seed"], "seed");
/** What waits here goes up, and the account has it. */
const inAccount = (shown: Record<string, unknown>) => vi.waitFor(async () => {
  await accountSync.get().engine!.sync();
  expect(account()?.shown).toMatchObject(shown);
}, 3_000);

let person = 0;
beforeEach(() => {
  data.clear();
  blocked = false;
  memoryStores.clear();
  memoryServer.rows.clear();
  person++;
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  await accountSync.use(null);
});
const signIn = () => accountSync.use(`u${person}`);

describe("ids in the account", () => {
  it("lower case with dashes, as the account takes them", () => {
    expect(markId("guideSeen")).toBe("seen-guide");
    expect(markId("queueIntroSeen")).toBe("seen-queue-intro");
    expect(markId("tipSeen.underlay")).toBe("seen-tip-underlay");
    expect(markId("tipSeen.autofillReview")).toBe("seen-tip-autofill-review");
  });
});

describe("signed out", () => {
  it("this browser's own marks, answered at once", async () => {
    await accountSync.use(null);
    expect(seenMarks.now("guideSeen")).toBe(false);
    expect(seenMarks.mark("guideSeen")).toBe(true);
    expect(data.get("xbird.guideSeen")).toBe("1");
    expect(await seenMarks.has("guideSeen")).toBe(true);
    expect(await seenMarks.version("3.0.3")).toBeNull();
    expect(account()).toBeUndefined();
  });

  it("storage that can't be written: said, so nothing opens on every visit", async () => {
    await accountSync.use(null);
    blocked = true;
    expect(await seenMarks.has("guideSeen")).toBe(false);
    expect(seenMarks.mark("guideSeen")).toBe(false);
    expect(seenMarks.markVersion("3.0.3")).toBe(false);
  });
});

describe("signed in", () => {
  it("a mark goes to this browser and to the account, beside the tips already there", async () => {
    seed({ override: 5 });
    await signIn();
    expect(await seenMarks.has("tipSeen.autofillReview")).toBe(false);
    seenMarks.mark("tipSeen.autofillReview");
    expect(data.get("xbird.tipSeen.autofillReview")).toBe("1");
    await inAccount({ override: 5, "seen-tip-autofill-review": expect.any(Number) });
    expect(account()!.since).toBe("2025-12-01");
  });

  it("seen on another device, nothing stored here: known after the account's first read", async () => {
    seed({ "seen-guide": 7 });
    void signIn();
    expect(seenMarks.now("guideSeen")).toBeNull();
    expect(await seenMarks.has("guideSeen")).toBe(true);
    expect(seenMarks.now("guideSeen")).toBe(true);
    expect(await seenMarks.has("queueIntroSeen")).toBe(false);
  });

  it("a new account: not seen, said as soon as its (empty) first read is done", async () => {
    void signIn();
    const from = performance.now();
    expect(await seenMarks.has("guideSeen")).toBe(false);
    expect(performance.now() - from).toBeLessThan(2_000);
  });

  it("the account doesn't answer: after 4 s, this browser's own word", async () => {
    vi.spyOn(memoryServer, "transport").mockReturnValue({ pull: () => new Promise(() => {}), put: () => new Promise(() => {}), del: () => new Promise(() => {}) } as never);
    vi.useFakeTimers();
    void signIn();
    let said: boolean | null = null;
    void seenMarks.has("guideSeen").then((v) => (said = v));
    await vi.advanceTimersByTimeAsync(3_900);
    expect(said).toBeNull();
    await vi.advanceTimersByTimeAsync(200);
    expect(said).toBe(false);
  });

  it("marked here before the account kept marks: sent up the first time it's found, once", async () => {
    data.set("xbird.guideSeen", "1");
    await signIn();
    expect(await seenMarks.has("guideSeen")).toBe(true);
    await inAccount({ "seen-guide": expect.any(Number) });
    const first = account()!.shown["seen-guide"];
    expect(await seenMarks.has("guideSeen")).toBe(true);
    await accountSync.get().engine!.sync();
    expect(account()!.shown["seen-guide"]).toBe(first);
    expect(data.get("xbird.guideSeen")).toBe("1");
  });
});

describe("the version whose notes were seen", () => {
  it("kept in the account as one number", async () => {
    await signIn();
    expect(seenMarks.markVersion("3.10.2")).toBe(true);
    expect(data.get("xbird.seenVersion")).toBe("3.10.2");
    await inAccount({ "seen-version": 3_010_002 });
  });

  it("the later of this browser's and the account's", async () => {
    seed({ "seen-version": 3_000_003 });
    await signIn();
    expect(await seenMarks.version("3.1.0")).toBe("3.0.3");
    data.set("xbird.seenVersion", "3.0.2");
    expect(await seenMarks.version("3.1.0")).toBe("3.0.3");
    data.set("xbird.seenVersion", "3.0.10");
    expect(await seenMarks.version("3.1.0")).toBe("3.0.10");
  });

  it("marked again: nothing more is sent", async () => {
    seed({ "seen-version": 3_000_003 });
    await signIn();
    await seenMarks.version("3.0.3");
    seenMarks.markVersion("3.0.3");
    expect(data.get("xbird.seenVersion")).toBe("3.0.3");
    await accountSync.get().engine!.sync();
    expect(accountSync.get().engine!.pending()).toBe(0);
    expect(memoryServer.rows.get("tips/tips")!.rev).toBe(1);
  });

  it("already seen here: answered at once, and the account learns it", async () => {
    seed({ "seen-version": 3_000_002 });
    data.set("xbird.seenVersion", "3.0.3");
    await signIn();
    expect(await seenMarks.version("3.0.3")).toBe("3.0.3");
    await inAccount({ "seen-version": 3_000_003 });
  });
});
