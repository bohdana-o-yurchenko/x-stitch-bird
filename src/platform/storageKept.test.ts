import { afterEach, describe, expect, it, vi } from "vitest";
import { storageKept } from "./storageKept";

const withStorage = (s: unknown) => vi.stubGlobal("navigator", { storage: s });
afterEach(() => vi.unstubAllGlobals());

describe("storage kept (mobile 1.11)", () => {
  it("asks once when it isn't kept, then says what the browser answered", async () => {
    let kept = false;
    const persist = vi.fn(async () => (kept = true));
    withStorage({ persisted: async () => kept, persist });
    await storageKept.ask();
    expect(persist).toHaveBeenCalledTimes(1);
    expect(storageKept.get()).toBe("kept");
    await storageKept.ask();
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it("a refusal is 'may clear', not an error; no API is 'unknown'", async () => {
    withStorage({ persisted: async () => false, persist: async () => false });
    await storageKept.ask();
    expect(storageKept.get()).toBe("mayClear");
    withStorage({ persisted: async () => false, persist: async () => { throw new Error("no"); } });
    await expect(storageKept.ask()).resolves.toBeUndefined();
    withStorage(undefined);
    await storageKept.ask();
    expect(storageKept.get()).toBe("unknown");
  });
});
