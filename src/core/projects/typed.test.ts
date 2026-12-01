import { describe, expect, it } from "vitest";
import { typedBeads, typedThreads } from "./typed";

describe("colours typed as a list (SPEC §15.71)", () => {
  it("floss: DMC unless a brand is said, which then holds; an amount in metres after the code; unknown parts given back", () => {
    const r = typedThreads("310 2.5, ecru; anchor 403 1, 1\n dmc 3865, 99999, hello world");
    expect(r.found.map((t) => [t.ref, t.metres])).toEqual([["dmc:310", 2.5], ["dmc:Ecru", 0], ["anchor:403", 1], ["anchor:1", 0], ["dmc:3865", 0]]);
    expect(r.unknown).toEqual(["99999", "hello world"]);
  });

  it("a comma for decimals, and Madeira by its first letters", () => {
    expect(typedThreads("310 1,5").found[0]!.metres).toBe(1.5);
    expect(typedThreads("mad 0101").found[0]?.brand).toBe("Madeira");
  });

  it("beads: Mill Hill unless said; an amount in beads; a pack size comes along", () => {
    const r = typedBeads("00557 30, preciosa 13600 200");
    expect(r.found.map((b) => [b.brand, b.code, b.beads])).toEqual([["Mill Hill", "00557", 30], ["Preciosa", "13600", 200]]);
    expect(r.found[0]!.pack).toBeGreaterThan(0);
  });
});
