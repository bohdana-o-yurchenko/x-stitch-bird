import { afterEach, describe, expect, it, vi } from "vitest";
import { storageKey } from "./storageKey";
import { readStored, writeStored } from "./storedJson";

/** A browser storage holding what's given. */
function storage(entries: Record<string, string> = {}) {
  const map = new Map(Object.entries(entries));
  vi.stubGlobal("localStorage", { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) });
  return map;
}
const blocked = () => {
  throw new Error("blocked");
};
const clean = (v: unknown) => ({ got: v });

afterEach(() => vi.unstubAllGlobals());

describe("readStored", () => {
  it("gives what's stored to the cleaner", () => {
    storage({ [storageKey("toolbar")]: '{"shapes":true}' });
    expect(readStored("toolbar", clean)).toEqual({ got: { shapes: true } });
  });

  it("gives null for a missing, empty or broken value", () => {
    storage();
    expect(readStored("toolbar", clean)).toEqual({ got: null });
    storage({ [storageKey("toolbar")]: "" });
    expect(readStored("toolbar", clean)).toEqual({ got: null });
    storage({ [storageKey("toolbar")]: "{oops" });
    expect(readStored("toolbar", clean)).toEqual({ got: null });
  });

  it("gives null when the storage can't be reached", () => {
    vi.stubGlobal("localStorage", { getItem: blocked });
    expect(readStored("toolbar", clean)).toEqual({ got: null });
  });

  it("gives null when the cleaner can't take what's stored", () => {
    storage({ [storageKey("toolbar")]: "5" });
    expect(readStored("toolbar", (v) => (v === null ? "default" : (v as { a: { b: string } }).a.b))).toBe("default");
  });
});

describe("writeStored", () => {
  it("stores the value as JSON", () => {
    const map = storage();
    writeStored("toolbar", { shapes: true });
    expect(map.get(storageKey("toolbar"))).toBe('{"shapes":true}');
  });

  it("never throws", () => {
    vi.stubGlobal("localStorage", { setItem: blocked });
    expect(() => writeStored("toolbar", {})).not.toThrow();
  });
});
