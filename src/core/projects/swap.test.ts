import { describe, expect, it } from "vitest";
import { availableTo, coverOf, needAs, skeinsOf, stashFirst } from "./swap";

const thread = { ref: "dmc:310", brand: "DMC", code: "310", name: "", hex: "#000000", metres: 12 };

describe("replacing a colour", () => {
  it("the need in the other kind, and in skeins", () => {
    expect(needAs(thread, "thread", undefined)).toBe(12);
    const beads = needAs(thread, "bead", { count: 14, base: "fabric" });
    expect(needAs({ ref: "bead:00557", brand: "Mill Hill", code: "00557", name: "", hex: "#000000", beads }, "bead", undefined)).toBe(beads);
    expect(skeinsOf(12, "DMC")).toBe(2);
  });
  it("what's free for this project: others' share off, its own kept", () => {
    const held = { have: 20, coming: 0, booked: 14, by: [{ project: "a", amount: 8, pinned: false }, { project: "b", amount: 6, pinned: false }] };
    expect([availableTo(held, 20, "a"), availableTo(held, 20, undefined), availableTo(undefined, 5, "a")]).toEqual([14, 6, 5]);
    expect(coverOf(12, 4)).toEqual({ inStash: 4, short: 8 });
  });
  it("stash first, then nearest", () => {
    expect(stashFirst([{ d: 1, free: 0 }, { d: 3, free: 4 }, { d: 2, free: 1 }], 2)).toEqual([{ d: 2, free: 1 }, { d: 3, free: 4 }]);
  });
});
