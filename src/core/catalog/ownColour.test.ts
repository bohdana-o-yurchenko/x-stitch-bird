import { describe, expect, it } from "vitest";
import { CUSTOM_SERIES, ORGANIZER } from "./catalog";
import { asHex, checkOwnColour, formSeries, savedSeries } from "./ownColour";

const reserved = [ORGANIZER, "Numbered organizer"];

describe("one's own colour", () => {
  it("shows a bead's Custom series as none", () => {
    expect([formSeries(CUSTOM_SERIES), formSeries(undefined), formSeries("Silk")]).toEqual(["", "", "Silk"]);
  });

  it("keeps the series typed; a bead with none is in Custom, a thread and an organizer's bead in none", () => {
    expect(savedSeries("thread", { brand: "DMC", series: " Silk " })).toBe("Silk");
    expect(savedSeries("thread", { brand: "DMC", series: "" })).toBeUndefined();
    expect(savedSeries("bead", { brand: "Mill Hill", series: " " })).toBe(CUSTOM_SERIES);
    expect(savedSeries("bead", { brand: ORGANIZER, series: "" })).toBeUndefined();
  });

  it("writes a colour with # and capitals", () => expect([asHex("a1b2c3"), asHex("#a1b2c3")]).toEqual(["#A1B2C3", "#A1B2C3"]));

  it("names the first problem: no brand, no code, a reserved name, a code in use", () => {
    expect(checkOwnColour({ brand: " ", code: " " })).toBe("noBrand");
    expect(checkOwnColour({ brand: "DMC", code: " " }, { reserved, taken: true })).toBe("noCode");
    expect(checkOwnColour({ brand: " numbered ORGANIZER ", code: "1" }, { reserved, taken: true })).toBe("reservedBrand");
    expect(checkOwnColour({ brand: "DMC", code: "1" }, { reserved, taken: true })).toBe("codeTaken");
    expect(checkOwnColour({ brand: "DMC", code: "1" }, { reserved })).toBeNull();
  });

  it("checks only the fields given", () => {
    expect(checkOwnColour({ brand: "DMC" }, { reserved })).toBeNull();
    expect(checkOwnColour({ brand: "" })).toBe("noBrand");
    expect(checkOwnColour({ code: "" })).toBe("noCode");
  });
});
