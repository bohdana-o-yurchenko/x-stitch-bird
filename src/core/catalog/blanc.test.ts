import { expect, it } from "vitest";
import { lookHex, lookLabel } from "../fabrics/fabrics";
import { resolveCode } from "../formats/oxs/importOxs";
import { threadOf } from "../formats/pdfChart/key";
import { typedThreads } from "../projects/typed";
import { ANCHOR, brandCode, CXC, DMC_BY_CODE, libraryColor, matchesQuery } from "./catalog";
import { flossFor } from "./colourInfo";

it("shows DMC's white as Blanc, under the id saved work has", () => {
  const white = libraryColor("dmc:White")!;
  expect([brandCode(white), white.name]).toEqual(["DMC Blanc", "White"]);
  expect(libraryColor("dmc:Blanc")).toBeUndefined();
  expect(DMC_BY_CODE.get("White")).toBe(white);
  expect(CXC.find((e) => e.id === "cxc:White")).toMatchObject({ code: "White", dmc: "White" });
});

it("finds it by either word", () => {
  const white = libraryColor("dmc:White")!;
  for (const q of ["blanc", "Blanc", "white"]) expect(matchesQuery(white, q)).toBe(true);
  for (const w of ["blanc", "white", "White"]) {
    expect(typedThreads(w).found.map((x) => x.ref)).toEqual(["dmc:White"]);
    expect(resolveCode(`DMC ${w}`, "", "FFFFFF", false, {})).toBe("dmc:White");
    expect(threadOf(`DMC ${w}`)!.ids).toEqual(["dmc:White"]);
  }
});

it("keeps its equivalents and saved fabric looks", () => {
  const anchor = ANCHOR.find((e) => e.dmc === "White")!;
  expect(matchesQuery(anchor, "dmc blanc") && matchesQuery(anchor, "dmc white")).toBe(true);
  expect(lookHex({ dmc: ["White"] })).toBe(libraryColor("dmc:White")!.hex);
  expect(lookLabel({ dmc: ["White"] })).toBe("DMC Blanc");
  expect(flossFor({ ...anchor, kind: "bead", brand: "Mill Hill" })).toMatchObject({ entry: { id: "dmc:White" } });
});
