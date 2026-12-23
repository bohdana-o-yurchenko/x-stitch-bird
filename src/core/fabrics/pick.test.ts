import { describe, expect, it } from "vitest";
import { pickedCount, pickFabrics } from "./pick";
import { FABRICS, type Fabric } from "./fabrics";

const fabric = (o: Partial<Fabric>): Fabric => ({ id: "fabric:x", maker: "Home", line: "Aida", type: "aida", count: 14, code: "1", colourName: "Moss", look: null, checked: false, ...o });
const all = [fabric({ id: "a", count: 16 }), fabric({ id: "b", count: 28, type: "linen", line: "Cashel" }), fabric({ id: "c", count: 14, maker: "Other" }), fabric({ id: "d", count: 14 })];
const ids = (f: Partial<Parameters<typeof pickFabrics>[1]>) => pickFabrics(all, { maker: "", type: "", query: "", count: 14, ...f }).map((x) => x.id);

describe("pickFabrics", () => {
  it("puts the design's count, and twice it, first — the rest in their order", () => {
    expect(ids({})).toEqual(["b", "c", "d", "a"]);
    expect(ids({ count: 16 })).toEqual(["a", "b", "c", "d"]);
  });
  it("narrows by maker, type and words (the colour or the article)", () => {
    expect(ids({ maker: "Other" })).toEqual(["c"]);
    expect(ids({ type: "linen" })).toEqual(["b"]);
    expect(ids({ query: " cashel 28 " })).toEqual(["b"]);
    expect(ids({ query: "moss", maker: "Home" })).toEqual(["b", "d", "a"]);
    expect(ids({ query: "zzz" })).toEqual([]);
  });
  it("searches the colour's name in the language asked", () => {
    const uk = [fabric({ id: "u", colourName: "Moss", colourNameUk: "Мох" })];
    const found = (query: string, locale?: string) => pickFabrics(uk, { maker: "", type: "", query, count: 14, locale }).length;
    expect([found("мох", "uk"), found("мох"), found("moss", "uk"), found("moss")]).toEqual([1, 0, 0, 1]);
  });
  it("lists the whole catalogue with nothing asked", () => {
    expect(pickFabrics(FABRICS, { maker: "", type: "", query: "", count: 14 })).toHaveLength(FABRICS.length);
  });
});

describe("pickedCount", () => {
  it("is aida's own count, evenweave's and linen's over one or two", () => {
    expect(pickedCount(fabric({ count: 14 }), 2)).toBe(14);
    expect(pickedCount(fabric({ type: "linen", count: 32 }), 2)).toBe(16);
    expect(pickedCount(fabric({ type: "evenweave", count: 25 }), 1)).toBe(25);
  });
});
