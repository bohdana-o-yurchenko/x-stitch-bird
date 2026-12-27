import { describe, expect, it } from "vitest";
import { amountLanes, readAmount } from "./amount";

describe("an amount typed", () => {
  it("floss: skeins, metres, both; half a skein is its metres", () => {
    expect(readAmount("2", "thread")).toEqual({ whole: 2, part: 0 });
    expect(readAmount("3м", "thread")).toEqual({ whole: 0, part: 3 });
    expect(readAmount("2 + 3м", "thread")).toEqual({ whole: 2, part: 3 });
    expect(readAmount("2 skeins + 3.5 m", "thread")).toEqual({ whole: 2, part: 3.5 });
    expect(readAmount("2 мотки", "thread")).toEqual({ whole: 2, part: 0 });
    expect(readAmount("½", "thread")).toEqual({ whole: 0, part: 4 });
    expect(readAmount("1,5", "thread", { metres: 10 })).toEqual({ whole: 1, part: 5 });
    expect(readAmount("", "thread")).toEqual({ whole: 0, part: 0 });
  });
  it("beads: packs, grams, loose ones", () => {
    expect(readAmount("2 + 30шт", "bead", { pack: 165 })).toEqual({ whole: 2, part: 30 });
    expect(readAmount("½", "bead", { pack: 165 })).toEqual({ whole: 0, part: 83 });
    expect(readAmount("½", "bead")).toBeNull();
    expect(readAmount("12,5 г + 30 шт", "gram")).toEqual({ whole: 12.5, part: 30 });
  });
  it("what can't be read is said so", () => {
    for (const x of ["два", "2 + ", "3x", "-1", "2 шт", "99999"]) expect(readAmount(x, "thread")).toBeNull();
    expect(readAmount("3м", "bead", { pack: 165 })).toBeNull();
  });
});

it("the lanes: loose beads only up to what a pack holds, none for beads counted by piece", () => {
  expect(amountLanes("thread").part[0]).toBe(0.5);
  expect(amountLanes("bead", 100).part).toEqual([30, 60, 90]);
  expect(amountLanes("bead", 12).part).toEqual([]);
  expect(amountLanes("gram").whole.at(-1)).toBe(30);
});
