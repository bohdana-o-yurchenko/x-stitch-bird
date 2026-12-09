import { describe, expect, it } from "vitest";
import { importOxs, resolveCode } from "../formats/oxs/importOxs";
import { threadOf } from "../formats/pdfChart/key";
import { typedThreads } from "../projects/typed";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { inOtherBrands, seriesChoices } from "./colourInfo";
import { brandCode, byNumber, DMC, DMC_LINES, DMC_STRANDED, libraryColor, matchesQuery, THREAD_CATALOGUES } from "./catalog";

describe("Anchor and Madeira catalogues (open data, NOTICE.md)", () => {
  it("are built in next to DMC, with codes, names, colours — and Anchor's DMC equivalents", () => {
    expect(Object.keys(THREAD_CATALOGUES)).toEqual(["DMC", "Anchor", "Madeira", "Dimensions", "Avrora", "CXC"]);
    expect(THREAD_CATALOGUES.Anchor!.length).toBe(445);
    expect(THREAD_CATALOGUES.Madeira!.length).toBe(369);
    const a = libraryColor("anchor:403")!;
    expect([brandCode(a), a.name, a.dmc]).toEqual(["Anchor 403", "Black", "310"]);
    expect(libraryColor("madeira:Black")?.hex).toBe("#000000");
    // DMC first, then Anchor, then Madeira
    expect([libraryColor("madeira:2713")!, a, libraryColor("dmc:310")!].sort(byNumber).map((e) => e.brand)).toEqual(["DMC", "Anchor", "Madeira"]);
  });

  it("OXS from other apps: a number named with its brand is that brand's colour", () => {
    const xml = `<?xml version="1.0"?><chart><format comments01="" /><properties oxsversion="1.0" software="x" chartheight="1" chartwidth="2" stitchesperinch="14" /><palette>
      <palette_item index="0" number="cloth" name="cloth" color="FFFFFF" />
      <palette_item index="1" number="Anchor 403" name="Black" color="000000" strands="2" />
      <palette_item index="2" number="2713" name="Madeira Pink Purple" color="BE839D" strands="2" />
    </palette><fullstitches><stitch x="0" y="0" palindex="1" /><stitch x="1" y="0" palindex="2" /></fullstitches></chart>`;
    const { pattern } = importOxs(xml, ALL_SYMBOLS);
    expect(pattern.key.filter(Boolean).map((e) => e!.src).sort()).toEqual(["anchor:403", "madeira:2713"]);
  });
});

describe("CXC (DMC's numbers, its own floss)", () => {
  it("has DMC's colours without 01–35, each with its DMC equivalent", () => {
    const c = libraryColor("cxc:310")!;
    expect([brandCode(c), c.hex, c.dmc]).toEqual(["CXC 310", libraryColor("dmc:310")!.hex, "310"]);
    expect(THREAD_CATALOGUES.CXC!.length).toBe(DMC.length - 35);
    expect([libraryColor("cxc:01"), libraryColor("cxc:35")]).toEqual([undefined, undefined]);
  });

  it("is read by name, in Latin or Cyrillic letters: OXS, a PDF's key, a typed list", () => {
    expect(["CXC 310", "СХС 310", "cxc-310"].map((n) => resolveCode(n, "Black", "000000", false, {}))).toEqual(["cxc:310", "cxc:310", "cxc:310"]);
    expect(resolveCode("310", "Black", "000000", false, {})).toBe("dmc:310");
    expect(["CXC 310 Black", "СХС310"].map((x) => threadOf(x)?.ids)).toEqual([["cxc:310"], ["cxc:310"]]);
    expect(typedThreads("схс 310 2, cxc 666, dmc 310").found.map((n) => n.ref)).toEqual(["cxc:310", "cxc:666", "dmc:310"]);
  });
});

describe("Preciosa Rocailles (from Preciosa's sample cards)", () => {
  it("a second bead brand: codes with their finish; the same code in another finish is its own colour", async () => {
    const { BEAD_CATALOGUES, PRECIOSA } = await import("./catalog");
    expect(Object.keys(BEAD_CATALOGUES)).toEqual(["Mill Hill", "Preciosa"]);
    expect(PRECIOSA.length).toBeGreaterThan(600);
    expect(new Set(PRECIOSA.map((e) => e.id)).size).toBe(PRECIOSA.length);
    const plain = libraryColor("preciosa:13600")!, matt = libraryColor("preciosa:13600/33139001")!;
    expect([brandCode(plain), plain.name, matt.name]).toEqual(["Preciosa 13600", "Natural Opaque", "Opaque - Matt"]);
    expect(plain.kind).toBe("bead");
  });
});

describe("DMC's lines (codes from DMC's product pages, NOTICE.md)", () => {
  it("are DMC's, each its stranded twin with the line's letter, after stranded cotton", () => {
    const counts = Object.fromEntries(["Étoile", "Light Effects", "Satin"].map((l) => [l, DMC_LINES.filter((e) => e.series === l).length]));
    // Light Effects: 38 on DMC's page, 7 without a stranded twin wait for a colour of their own
    expect(counts).toEqual({ "Étoile": 35, "Light Effects": 31, Satin: 60 });
    const c = libraryColor("dmc:C310")!, twin = libraryColor("dmc:310")!;
    expect([brandCode(c), c.name, c.hex, c.dmc, c.series]).toEqual(["DMC C310", twin.name, twin.hex, "310", "Étoile"]);
    expect([libraryColor("dmc:CBlanc")?.dmc, libraryColor("dmc:E5200")?.dmc, libraryColor("dmc:S5200")?.dmc]).toEqual(["White", "B5200", "B5200"]);
    expect(libraryColor("dmc:E1010")).toBeUndefined();
    expect(THREAD_CATALOGUES.DMC!.length).toBe(DMC.length + DMC_LINES.length);
    expect(DMC.every((e) => e.series === DMC_STRANDED)).toBe(true);
  });

  it("match other brands through their twin", () => {
    const anchor = inOtherBrands(libraryColor("dmc:C310")!, THREAD_CATALOGUES).find((m) => m.brand === "Anchor")!;
    expect([anchor.entry.id, anchor.how]).toEqual(["anchor:403", "chart"]);
  });

  it("are found by their line's name, but stranded cotton isn't found by its own", () => {
    const all = THREAD_CATALOGUES.DMC!;
    expect(all.filter((e) => matchesQuery(e, "satin")).length).toBe(60);
    expect(all.filter((e) => matchesQuery(e, "spécial")).length).toBe(0);
  });

  it("are read from OXS files and PDF keys by code", () => {
    expect(["C310", "DMC E168", "s3371"].map((n) => resolveCode(n, "", "000000", false, {}))).toEqual(["dmc:C310", "dmc:E168", "dmc:S3371"]);
    expect(threadOf("DMC C310 Black")?.ids).toEqual(["dmc:C310"]);
    expect(threadOf("DMC 310 Black")?.ids).toEqual(["dmc:310"]);
  });
});

describe("series to put one's own colour in (SPEC §15.103)", () => {
  it("are the brand's (catalogue first), then one's own in that brand — never \"Custom\"", () => {
    const own = [
      { kind: "thread", brand: "dmc", series: "Diamant" },
      { kind: "thread", brand: "Anchor", series: "Marlitt" },
      { kind: "bead", brand: "Mill Hill", series: "Custom" },
      { kind: "bead", brand: "Mill Hill", series: "Charms" },
    ];
    expect(seriesChoices("thread", "DMC", own)).toEqual(["Mouliné Spécial", "Étoile", "Light Effects", "Satin", "Diamant"]);
    expect(seriesChoices("thread", "Weeks Dye Works", own)).toEqual([]);
    const beads = seriesChoices("bead", "Mill Hill", own);
    expect(beads[0]).toBe("Glass Seed");
    expect(beads.at(-1)).toBe("Charms");
    expect(beads).not.toContain("Custom");
  });
});
