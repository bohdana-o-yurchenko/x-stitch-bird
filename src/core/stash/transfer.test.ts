import { describe, expect, it } from "vitest";
import { FABRICS, fabricTitle } from "../fabrics/fabrics";
import { BEAD_CATALOGUES } from "../catalog/catalog";
import { emptyBead, emptyThread, stashId } from "./stash";
import { countByKind, parseStashCsv, readCsv, stashToCsv } from "./transfer";

const known = { threads: [{ id: "custom:a1", kind: "thread" as const, brand: "Madeira", code: "0099", name: "Mint", hex: "#9fd" }], fabrics: [] };
const fabric = FABRICS[0]!;
const preciosa = BEAD_CATALOGUES.Preciosa![0]!;

describe("the stash as a file (BACKLOG)", () => {
  it("reads back what it wrote: floss, beads (Preciosa by size), own colours, fabric pieces — orders left out", () => {
    const items = [
      { ...emptyThread("dmc:310"), skeins: 2, metres: 1.5 },
      { ...emptyThread("dmc:White"), skeins: 1 },
      { ...emptyThread("custom:a1"), skeins: 4 },
      { ...emptyThread("dmc:321"), ordered: { skeins: 2 } },
      { ...emptyBead(preciosa.id, "8/0"), grams: 7.5 },
      { id: "stash:p1", what: "fabric" as const, ref: fabric.id, w: 35, h: 50 },
      { id: "stash:p2", what: "fabric" as const, ref: fabric.id, w: 50, h: 70, ordered: true as const },
    ];
    const csv = stashToCsv(items, known, undefined, new Map([["dmc:310", "box 3, \"top\""], [fabric.id, "blue box"], ["dmc:999", "not in the stash"]]));
    expect(csv.split("\n")[0]).toBe("kind,brand,code,name,skeins,metres,packs,beads,leftovers,grams,size,width_cm,height_cm,note,id");
    expect(csv).not.toContain("dmc:321");
    const back = parseStashCsv(csv, known, "thread");
    expect(back.skipped).toEqual([]);
    expect(countByKind(back.items)).toEqual({ thread: 3, bead: 1, fabric: 1 });
    expect(back.items.find((i) => i.ref === "dmc:310")).toMatchObject({ skeins: 2, metres: 1.5 });
    // the notes: the colour's and the fabric's, apart from the stash; one not in the stash isn't in its file
    expect(back.notes).toEqual([{ what: "thread", ref: "dmc:310", text: "box 3, \"top\"" }, { what: "fabric", ref: fabric.id, text: "blue box" }]);
    expect(back.items.find((i) => i.ref === "dmc:White")).toMatchObject({ skeins: 1 });
    expect(back.items.find((i) => i.ref === "custom:a1")).toMatchObject({ skeins: 4 });
    expect(back.items.find((i) => i.what === "bead")).toMatchObject({ id: stashId(preciosa.id, "8/0"), grams: 7.5, size: "8/0" });
    expect(back.items.find((i) => i.what === "fabric")).toMatchObject({ ref: fabric.id, w: 35, h: 50 });
  });

  it("a file made by hand: Ukrainian headers, semicolons, decimal commas, no kind (the page's), no id", () => {
    const csv = "Бренд;Номер;Мотки;Метри\nDMC;310;2;\ndmc;blanc;1,5;\n;3865;1;\nMadeira;99;3;\nDMC;99999;1;\nDMC;310;x;";
    const r = parseStashCsv(csv, known, "thread");
    expect(r.items.find((i) => i.ref === "dmc:310")).toMatchObject({ skeins: 2 });
    expect(r.items.find((i) => i.ref === "dmc:White")).toMatchObject({ skeins: 1, metres: 4 });
    expect(r.items.find((i) => i.ref === "dmc:3865")).toMatchObject({ skeins: 1 });
    expect(r.items.find((i) => i.ref === "custom:a1")).toMatchObject({ skeins: 3 });
    expect(r.skipped).toEqual([{ line: 6, why: "colour" }, { line: 7, why: "amount" }]);
  });

  it("the same colour twice adds up; a fabric by its title; unknown kinds are said", () => {
    const csv = `kind,brand,code,skeins,name,width_cm,height_cm\nthread,DMC,310,1,,,\nfloss,DMC,310,2,,,\nfabric,,,,${fabricTitle(fabric)},25,35\nyarn,X,1,1,,,`;
    const r = parseStashCsv(csv, known, "bead");
    expect(r.items.find((i) => i.ref === "dmc:310")).toMatchObject({ skeins: 3 });
    expect(r.items.find((i) => i.what === "fabric")).toMatchObject({ w: 25, h: 35 });
    expect(r.skipped).toEqual([{ line: 5, why: "kind" }]);
  });

  it("CSV as spreadsheets write it: quotes, quoted line breaks, CRLF, a BOM", () => {
    expect(readCsv('﻿a,b\r\n"x, ""y""","1\n2"\r\n\r\n')).toEqual([["a", "b"], ['x, "y"', "1\n2"]]);
  });
});
