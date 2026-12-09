import { describe, expect, it } from "vitest";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { NAME } from "../text/limits";
import { importOxs } from "./oxs/importOxs";
import { chartToPattern, type ChartRead } from "./pdfChart/read";

/* B68 §12: a name read from a file over NAME is cut, and the full one kept in the pattern's notes (.xsd: its own test). */

const long = "Cosy Winter Cottage with Snowy Pines and a Little Red Fox at Dusk";

describe("names from files", () => {
  it(".oxs", () => {
    const { pattern: p } = importOxs(`<chart><format comments01="x"/><properties chartwidth="2" chartheight="2" charttitle="${long}"/><palette><palette_item index="0" number="cloth" name="cloth" color="FFFFFF"/></palette><fullstitches/></chart>`, ALL_SYMBOLS);
    expect(p.name.length).toBeLessThanOrEqual(NAME);
    expect(long.startsWith(p.name)).toBe(true);
    expect(p.meta.notes).toBe(long);
  });

  it(".oxs: a short one as it is, no notes", () => {
    const { pattern: p } = importOxs(`<chart><properties chartwidth="2" chartheight="2" charttitle="Owl"/><palette/></chart>`, ALL_SYMBOLS);
    expect(p.name).toBe("Owl");
    expect(p.meta.notes).toBeUndefined();
  });

  it("a PDF chart", () => {
    const read = { name: long, w: 2, h: 2, origin: { col: 0, row: 0 }, grids: [], symbols: [], cells: [], faded: [], lines: [], lineStyles: [], stated: null, count: null, issues: [] } as unknown as ChartRead;
    const p = chartToPattern(read, ALL_SYMBOLS);
    expect(p.name.length).toBeLessThanOrEqual(NAME);
    expect(p.meta.notes).toBe(long);
  });
});
