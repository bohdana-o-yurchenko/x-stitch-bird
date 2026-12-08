import { describe, expect, it } from "vitest";
import { beadExtra, formatThread, parseBeads, parseThread, withBeadField } from "./typed";
import { emptyBead } from "./stash";

describe("typing floss in the Stash manager", () => {
  it("reads skeins, halves and metres", () => {
    expect(parseThread("", 8)).toEqual({ skeins: 0, metres: 0 });
    expect(parseThread("2", 8)).toEqual({ skeins: 2, metres: 0 });
    expect(parseThread("½", 8)).toEqual({ skeins: 0, metres: 4 });
    expect(parseThread("1½", 8)).toEqual({ skeins: 1, metres: 4 });
    expect(parseThread("0,5", 8)).toEqual({ skeins: 0, metres: 4 });
    expect(parseThread("3m", 8)).toEqual({ skeins: 0, metres: 3 });
    expect(parseThread("3 м", 8)).toEqual({ skeins: 0, metres: 3 });
    expect(parseThread("2 + 1.5m", 8)).toEqual({ skeins: 2, metres: 1.5 });
  });
  it("refuses what isn't an amount", () => {
    for (const bad of ["abc", "m", "2 m m", "-1", "1..2"]) expect(parseThread(bad, 8)).toBeNull();
  });
  it("shows what it reads back the same", () => {
    expect(formatThread({ skeins: 2, metres: 1.5 }, "m")).toBe("2 + 1.5m");
    expect(formatThread({ skeins: 0, metres: 0 }, "m")).toBe("");
    expect(parseThread(formatThread({ skeins: 2, metres: 1.5 }, "м"), 8)).toEqual({ skeins: 2, metres: 1.5 });
  });
});

describe("typing beads", () => {
  it("reads the field's unit; grams may be parts", () => {
    expect(parseBeads("3", "packs")).toBe(3);
    expect(parseBeads("", "packs")).toBe(0);
    expect(parseBeads("2.5", "packs")).toBeNull();
    expect(parseBeads("7,5 g", "grams")).toBe(7.5);
    expect(parseBeads("x", "loose")).toBeNull();
  });
  it("keeps what isn't in the field", () => {
    const b = { ...emptyBead("mh:1"), scraps: 1, loose: 5 };
    expect(withBeadField(b, "packs", 2)).toMatchObject({ packs: 2, scraps: 1, loose: 5 });
    expect(beadExtra(b, "packs")).toBe(35);
  });
});
