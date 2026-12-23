import { describe, expect, it } from "vitest";
import { makeColor } from "../color/colorEntry";
import type { CustomColor } from "../pattern/types";
import { BEAD_CATALOGUES, libraryColor, THREAD_CATALOGUES } from "./catalog";
import { brandCounts, catalogueWithOwn, closestTo, makerSeries, nearestFirst, ofBrand, topPick } from "./pick";

const mine: CustomColor = { id: "custom:mine", kind: "thread", brand: "Silk", code: "1", name: "Night", hex: "#000001" } as CustomColor;
const black = libraryColor("dmc:310")!;
const size = (c: typeof THREAD_CATALOGUES) => Object.values(c).reduce((n, l) => n + l.length, 0);

describe("catalogueWithOwn", () => {
  it("is the kind's whole catalogue, then one's own of that kind", () => {
    const threads = catalogueWithOwn("thread", [mine]);
    expect(threads).toHaveLength(size(THREAD_CATALOGUES) + 1);
    expect(threads.at(-1)).toMatchObject({ entry: { id: "custom:mine", brand: "Silk" }, own: mine });
    expect(catalogueWithOwn("bead", [mine])).toHaveLength(size(BEAD_CATALOGUES));
  });
});

describe("nearestFirst", () => {
  const items = catalogueWithOwn("thread", [mine]);
  it("orders by how near a colour looks", () => {
    const near = nearestFirst(items, black);
    expect(near[0]!.d).toBe(0);
    expect(near.every((x, i) => !i || x.d >= near[i - 1]!.d)).toBe(true);
  });
  it("leaves the order alone with nothing to be near", () => {
    expect(nearestFirst(items, null).map((x) => x.entry.id)).toEqual(items.map((x) => x.entry.id));
  });
});

describe("brandCounts", () => {
  it("lists the built-in brands first, with none too, then the rest by name", () => {
    const own = (brand: string) => ({ entry: makeColor({ id: brand, kind: "thread", brand, code: "1", name: "", hex: "#000000", order: 0 }), own: null });
    expect(brandCounts([own("Zed"), own("DMC"), own("Abc")], ["DMC", "Anchor"])).toEqual([["DMC", 1], ["Anchor", 0], ["Abc", 1], ["Zed", 1]]);
  });
});

describe("a brand's own list", () => {
  const bead: CustomColor = { id: "custom:bead", kind: "bead", brand: "Preciosa", code: "x1", name: "Mine", hex: "#112233", series: "Matt" };
  const beads = catalogueWithOwn("bead", [bead]), threads = catalogueWithOwn("thread", [mine]);
  it("counts every finish of the maker's, never one's own", () => {
    const finishes = new Set(BEAD_CATALOGUES.Preciosa!.map((e) => e.series));
    const list = makerSeries(beads, "Preciosa");
    expect(list.map(([name]) => name)).toEqual([...finishes]);
    expect(list.reduce((n, [, count]) => n + count, 0)).toBe(BEAD_CATALOGUES.Preciosa!.length);
  });
  it("names no series where there's one or none", () => {
    expect(makerSeries(threads, "Anchor")).toEqual([]);
    expect(makerSeries(threads, "Silk")).toEqual([]);
  });
  it("is the maker's colours, then one's own, narrowed by a finish and by words", () => {
    const all = ofBrand(beads, { brand: "Preciosa", series: null, query: "" });
    expect(all).toHaveLength(BEAD_CATALOGUES.Preciosa!.length + 1);
    expect(all.at(-1)!.entry.id).toBe("custom:bead");
    const [finish, count] = makerSeries(beads, "Preciosa")[0]!;
    expect(ofBrand(beads, { brand: "Preciosa", series: finish, query: "" })).toHaveLength(count);
    expect(ofBrand(threads, { brand: "DMC", series: null, query: "310" }).map((i) => i.entry.id)).toContain("dmc:310");
    expect(ofBrand(threads, { brand: "DMC", series: null, query: "#000000" })).toEqual([]);
  });
});

describe("topPick", () => {
  const colour = (code: string) => makeColor({ id: code, kind: "thread", brand: "DMC", code, name: "", hex: "#000000", order: 0 });
  const listed = [colour("310"), colour("31"), colour("White")];
  it("takes the exact code, whatever is listed first — letters' case and spaces aside", () => {
    expect(topPick(listed, "31")!.code).toBe("31");
    expect(topPick(listed, " white ")!.code).toBe("White");
  });
  it("else takes the first listed", () => {
    expect(topPick(listed, "3")!.code).toBe("310");
  });
  it("takes nothing with nothing typed, or nothing listed", () => {
    expect(topPick(listed, "  ")).toBeUndefined();
    expect(topPick([], "31")).toBeUndefined();
  });
});

describe("closestTo", () => {
  const items = nearestFirst(catalogueWithOwn("thread", []).filter((i) => i.entry.id !== "dmc:310"), black);
  const of = (stash: string[]) => closestTo({ ref: "dmc:310", target: black, kind: "thread", items, stashRefs: new Set(stash), free: (ref) => (stash.includes(ref) ? 4 : 0), n: 4 });
  it("offers at most n, never the colour itself, each once", () => {
    const ids = of([]).map((x) => x.entry.id);
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(4);
    expect(ids).not.toContain("dmc:310");
  });
  it("puts what the stash can give first", () => {
    expect(of(["anchor:403"])[0]).toMatchObject({ entry: { id: "anchor:403" }, free: 4 });
  });
  it("takes the nearest of all for a colour of another kind", () => {
    const beads = nearestFirst(catalogueWithOwn("bead", []), black);
    const found = closestTo({ ref: "dmc:310", target: black, kind: "bead", items: beads, stashRefs: new Set(), free: () => 0, n: 4 });
    expect(found.map((x) => x.entry.id)).toEqual(beads.slice(0, 4).map((x) => x.entry.id));
    expect(found.every((x) => x.how !== "chart")).toBe(true);
  });
});
