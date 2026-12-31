import { describe, expect, it } from "vitest";
import { pickDesigns } from "./pickDesigns";

/* Picking a design for a project (redesign L8): the same in New project and in linking one. */

const designs = [{ id: "a", name: "Лелеки", updatedAt: 1 }, { id: "b", name: "Човен", updatedAt: 3 }, { id: "c", name: "Волове очко", updatedAt: 2 }, { id: "d", name: "Лелека", updatedAt: 4 }];
const coverage = new Map([["a", { have: 20, all: 24 }], ["b", { have: 3, all: 18 }], ["c", { have: 5, all: 5 }], ["d", { have: 0, all: 0 }]]);
const ids = (o: Parameters<typeof pickDesigns>[1]) => pickDesigns(designs, o).map((d) => d.id);

describe("picking a design", () => {
  it("the latest first", () => expect(ids({ query: "", fromStash: false, coverage })).toEqual(["d", "b", "c", "a"]));
  it("most of it in the stash first, the latest among equals; as the latest while the stash isn't known", () => {
    expect(ids({ query: "", fromStash: true, coverage })).toEqual(["c", "a", "b", "d"]);
    expect(ids({ query: "", fromStash: true, coverage: null })).toEqual(["d", "b", "c", "a"]);
  });
  it("found by a part of its name, whatever the case and the spaces around", () => {
    expect(ids({ query: "  ЛЕЛЕК ", fromStash: true, coverage })).toEqual(["a", "d"]);
    expect(ids({ query: "сова", fromStash: false, coverage })).toEqual([]);
  });
  it("the list given stays as it was", () => {
    pickDesigns(designs, { query: "", fromStash: true, coverage });
    expect(designs.map((d) => d.id)).toEqual(["a", "b", "c", "d"]);
  });
});
