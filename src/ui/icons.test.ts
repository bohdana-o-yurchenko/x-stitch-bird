// One sign, one meaning (the canvas's board F-icons): no drawing has two names, and what other levels name by a word is here.
import { describe, expect, it } from "vitest";
import { PLACEMENT_TOOLS, TOOLS } from "@/editor/tools/registry";
import { ICONS } from "./kit/icons";

describe("the signs", () => {
  it("no two names have one drawing", () => {
    const names = Object.groupBy(Object.entries(ICONS), ([, d]) => d);
    expect(Object.values(names).filter((n) => n!.length > 1).map((n) => n!.map(([k]) => k))).toEqual([]);
  });

  it("every tool of the editor has its sign", () => {
    expect([...TOOLS, ...Object.values(PLACEMENT_TOOLS)].map((t) => t.icon).filter((i) => !(i in ICONS))).toEqual([]);
  });
});
