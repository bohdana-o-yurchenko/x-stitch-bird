import { describe, expect, it } from "vitest";
import { DMC_BY_CODE } from "../catalog/catalog";
import { mixHex } from "../color/colorEntry";
import { catalogueFabric, fabricEntry, fabricName, FABRICS, lookHex, lookLabel, UNKNOWN_LOOK } from "./fabrics";

describe("real fabrics (SPEC §15.69)", () => {
  it("each article in each of its colours, with an id that names maker, article and colour", () => {
    const lugana = catalogueFabric("fabric:zweigart-3835/101");
    expect(lugana).toMatchObject({ maker: "Zweigart", line: "Lugana", article: "3835", type: "evenweave", count: 25, code: "101" });
    expect(catalogueFabric("fabric:dmc-aida-14/712")).toMatchObject({ maker: "DMC", line: "Aida", count: 14, look: { dmc: ["712"] } });
    expect(new Set(FABRICS.map((f) => f.id)).size).toBe(FABRICS.length);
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
