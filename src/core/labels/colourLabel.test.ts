import { describe, expect, it } from "vitest";
import { colourLabel, shownName } from "./colourLabel";

const black = { brand: "DMC", code: "310", name: "Black", hex: "#000000" };

describe("colourLabel", () => {
  it("brand and code, then the name", () => expect(colourLabel(black)).toEqual({ label: "DMC 310", name: "Black", hex: "#000000", round: false }));

  it("leaves out a name that is the code", () => expect(colourLabel({ ...black, name: "310" }).name).toBeUndefined());

  it("keeps an empty name empty, and none absent", () => {
    expect(shownName({ code: "310", name: "" })).toBe("");
    expect(shownName({ code: "310" })).toBeUndefined();
  });

  it("is round for a bead", () => {
    expect(colourLabel({ ...black, kind: "bead" }).round).toBe(true);
    expect(colourLabel({ ...black, kind: "thread" }).round).toBe(false);
  });
});
