import { describe, expect, it } from "vitest";
import { DMC_BY_CODE } from "@/core/catalog/catalog";
import { filterItems, sortItems, SORTS, VIEWS, type ItemFilter } from "./inventoryView";

const item = (code: string, own: boolean = false) => ({ entry: DMC_BY_CODE.get(code)!, own: own ? {} : null });
const list = [item("321"), item("B5200"), item("310", true), item("798")];
const codes = (l: readonly { entry: { code: string } }[]) => l.map((i) => i.entry.code);
const all: ItemFilter = { brand: null, onlyMine: false, family: null, series: null, query: "" };

describe("the Floss and Beads pages' views and order", () => {
  it("has three views and four sorts", () => {
    expect(VIEWS).toEqual(["gallery", "compact", "shopping"]);
    expect(SORTS).toEqual(["code", "name", "colour", "light"]);
  });

  it("sorts by number (letters after numbers), name, colour family and lightness", () => {
    expect(codes(sortItems(list, "code"))).toEqual(["310", "321", "798", "B5200"]);
    // Black, Delft Blue Dark, Red, Snow White
    expect(codes(sortItems(list, "name"))).toEqual(["310", "798", "321", "B5200"]);
    expect(codes(sortItems(list, "light"))).toEqual(["B5200", "321", "798", "310"]);
    expect(codes(sortItems(list, "colour"))).toEqual(["321", "798", "B5200", "310"]);
  });

  it("sorting an empty list gives an empty list, and never changes the one given", () => {
    expect(sortItems([], "name")).toEqual([]);
    sortItems(list, "code");
    expect(codes(list)).toEqual(["321", "B5200", "310", "798"]);
  });

  it("filters by brand, only mine, family, and by search", () => {
    expect(codes(filterItems(list, all))).toEqual(codes(list));
    expect(filterItems(list, { ...all, brand: "Anchor" })).toEqual([]);
    expect(codes(filterItems(list, { ...all, onlyMine: true }))).toEqual(["310"]);
    expect(codes(filterItems(list, { ...all, family: "blue" }))).toEqual(["798"]);
    expect(codes(filterItems(list, { ...all, query: "  310 " }))).toEqual(["310"]);
    expect(filterItems([], all)).toEqual([]);
  });

  it("a query starting with # is the beginning of the colour's hex", () => {
    const hex = DMC_BY_CODE.get("310")!.hex;
    expect(codes(filterItems(list, { ...all, query: hex.slice(0, 4).toUpperCase() }))).toEqual(["310"]);
    expect(filterItems(list, { ...all, query: "#zz" })).toEqual([]);
  });
});
