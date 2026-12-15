import { describe, expect, it } from "vitest";
import { DMC_BY_CODE } from "../catalog/catalog";
import { mixHex } from "../color/colorEntry";
import { canonicalFabricId, catalogueFabric, colourNameIn, fabricEntry, fabricName, FABRICS, lookAlikes, lookHex, lookLabel, UNKNOWN_LOOK } from "./fabrics";
import { cleanOwnFabric } from "./own";

describe("real fabrics (SPEC §15.69)", () => {
  it("each fabric of one count in each of its colours, with a frozen id — the maker's article (or a key of its own) and the colour", () => {
    const lugana = catalogueFabric("fabric:zweigart-3835/101");
    expect(lugana).toMatchObject({ maker: "Zweigart", line: "Lugana", article: "3835", type: "evenweave", count: 25, code: "101" });
    expect(catalogueFabric("fabric:dmc-aida-14/712")).toMatchObject({ maker: "DMC", line: "Aida", count: 14, look: { dmc: ["712"] } });
    expect(new Set(FABRICS.map((f) => f.id)).size).toBe(FABRICS.length);
    expect(lugana).not.toHaveProperty("material");
  });

  it("the maker's colour name in English with its Ukrainian translation, and the fabrics no longer made", () => {
    const f = catalogueFabric("fabric:zweigart-3984/101")!;
    expect(f).toMatchObject({ colourName: "Antique White", look: { dmc: ["3865"] } });
    expect(colourNameIn(f, "uk")).toBe("Античний білий");
    expect(colourNameIn(f, "en")).toBe("Antique White");
    expect(fabricEntry(f, 0, "uk").name).toBe("Античний білий");
    expect(catalogueFabric("fabric:zweigart-3984/5120")?.discontinued).toBe(true);
    expect(catalogueFabric("fabric:zweigart-3609/5120")).toBeUndefined();
    expect(catalogueFabric("fabric:zweigart-3984/101")?.discontinued).toBeUndefined();
  });

  it("an id finds its fabric; one that isn't the catalogue's is kept as it is", () => {
    expect(catalogueFabric("fabric:zweigart-3793/100")).toMatchObject({ article: "3793", code: "100" });
    expect(catalogueFabric("fabric:zweigart-3793/Ecru")?.id ?? null).toBe(null);
    for (const id of ["fabric:zweigart-3835/101", "fabric:own-abcd1234", "fabric:dmc-aida-14/712"]) expect(canonicalFabricId(id)).toBe(id);
  });

  it("one's own: maker, fabric, type, count and colour — an article number or material once stored is let go", () => {
    const f = cleanOwnFabric({ id: "fabric:own-abcd", maker: "Mine", line: "Aida", type: "aida", count: 14, material: "cotton", article: "1", code: "1", colourName: "", look: null });
    expect(f).toEqual({ id: "fabric:own-abcd", maker: "Mine", line: "Aida", type: "aida", count: 14, code: "1", colourName: "", look: null, checked: false, own: true });
  });

  it("a colour is drawn through DMC: exactly the floss, a blend mixed like strands, or a colour of its own", () => {
    expect(lookHex({ dmc: ["550"] })).toBe(DMC_BY_CODE.get("550")!.hex);
    const ecru = DMC_BY_CODE.get("Ecru")!, white = DMC_BY_CODE.get("3865")!;
    expect(lookHex({ dmc: ["3865", "Ecru"] })).toBe(mixHex([{ entry: white, n: 1 }, { entry: ecru, n: 1 }]));
    expect(lookHex({ hex: "#ABCDEF" })).toBe("#ABCDEF");
    expect(lookHex(null)).toBeNull();
    expect(lookHex({ dmc: ["no-such"] })).toBeNull();
    expect(lookLabel({ dmc: ["3865", "Ecru"] })).toBe("DMC 3865 + Ecru");
  });

  it("as a colour entry: maker as brand, the article as series; unknown looks grey", () => {
    const f = catalogueFabric("fabric:dmc-aida-18/Ecru")!;
    expect(fabricEntry(f)).toMatchObject({ brand: "DMC", code: "Ecru", series: "Aida 18 ct", hex: DMC_BY_CODE.get("Ecru")!.hex, dmc: "Ecru" });
    expect(fabricEntry({ ...f, look: null }).hex).toBe(UNKNOWN_LOOK);
    expect(fabricName(f)).toBe("DMC Aida 18 ct · Ecru");
    expect(fabricName(catalogueFabric("fabric:dmc-aida-14/712")!)).toBe("DMC Aida 14 ct · 712 Cream");
  });
});

describe("lookAlikes", () => {
  it("finds the same DMC in other fabrics, then similar ones — never its own article's colours", () => {
    const f = FABRICS.find((x) => x.look && "dmc" in x.look && x.look.dmc.join() === "3865" && x.maker === "DMC")!;
    const { exact, similar } = lookAlikes(f, FABRICS);
    expect(exact.length).toBeGreaterThan(0);
    for (const x of exact) expect(lookHex(x.look)).toBe(lookHex(f.look));
    const article = (x: typeof f) => `${x.maker}|${x.line}|${x.count}`;
    for (const x of [...exact, ...similar.map((s) => s.fabric)]) expect(article(x)).not.toBe(article(f));
    expect(similar.map((s) => s.d)).toEqual([...similar.map((s) => s.d)].sort((a, b) => a - b));
    for (const s of similar) expect(s.d).toBeLessThan(6);
  });
  it("is empty when the look isn't known", () => {
    expect(lookAlikes({ ...FABRICS[0]!, look: null }, FABRICS)).toEqual({ exact: [], similar: [] });
  });
});
