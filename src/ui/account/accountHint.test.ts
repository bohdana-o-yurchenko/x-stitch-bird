import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const owner = vi.hoisted(() => vi.fn());
vi.mock("@/editor/sync/patternOwner", () => ({ setPatternOwner: owner }));

const { ACCOUNT_BOOT_SCRIPT, lastAccount, lastUser, rememberSignedIn, restoreAccountMark } = await import("./accountHint");

let stored: Map<string, string>;
let dataset: Record<string, string>;
beforeEach(() => {
  stored = new Map();
  dataset = {};
  vi.stubGlobal("localStorage", { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => void stored.set(k, v), removeItem: (k: string) => void stored.delete(k) });
  vi.stubGlobal("document", { documentElement: { dataset } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  owner.mockReset();
});

const account = { id: "u", email: "a@b.c", name: "", role: "admin" };

describe("the signed-in hint", () => {
  it("nothing remembered: no mark, no one", () => {
    restoreAccountMark();
    expect(dataset).toEqual({});
    expect(lastUser()).toBeNull();
    expect(lastAccount()).toBeNull();
  });

  it("signing in is remembered and marked; the boot script names the same key", () => {
    rememberSignedIn(true, "u", account);
    expect(dataset.account).toBe("in");
    expect(lastUser()).toBe("u");
    // an empty name is left out of what's kept
    expect(lastAccount()).toEqual({ id: "u", email: "a@b.c", role: "admin" });
    expect(lastAccount()).toBe(lastAccount());
    expect(ACCOUNT_BOOT_SCRIPT).toContain('"xbird.signedIn"');
    delete dataset.account;
    restoreAccountMark();
    expect(dataset.account).toBe("in");
  });

  it("an account that isn't the last user's is not given", () => {
    rememberSignedIn(true, "other", { ...account, email: "new@b.c" });
    expect(lastAccount()).toBeNull();
  });

  it("the answer is cached by the stored text alone: a change of the last user by itself doesn't change it", () => {
    rememberSignedIn(true, "u", { ...account, email: "cached@b.c" });
    const first = lastAccount();
    stored.set("xbird.lastUser", "other");
    expect(lastAccount()).toBe(first);
  });

  it("signing out forgets all of it", () => {
    rememberSignedIn(true, "u", account);
    rememberSignedIn(false);
    expect(dataset).toEqual({});
    expect([...stored.keys()]).toEqual([]);
  });

  it("tells the patterns' stores who uses the browser, and who did before", async () => {
    rememberSignedIn(true, "u");
    await vi.waitFor(() => expect(owner).toHaveBeenLastCalledWith("u", null));
    rememberSignedIn(false);
    await vi.waitFor(() => expect(owner).toHaveBeenLastCalledWith(null, "u"));
  });
});
