import { describe, expect, it } from "vitest";
import { DEFAULT_LOOK, LOOKS, lookColour, lookShade, readLook } from "./looks";

describe("the ten looks", () => {
  it("are five colours, light and dark", () => {
    expect(new Set(LOOKS).size).toBe(10);
    expect(LOOKS.filter((l) => lookShade(l) === "dark").map(lookColour)).toEqual(["937", "797", "550", "3350", "900"]);
  });

  it("reads every theme of the version before", () => {
    const was = { terracotta: "900-light", olive: "937-light", royal: "797-light", rose: "3350-light", dark: "550-dark", black: "797-dark" };
    for (const [old, look] of Object.entries(was)) expect(readLook(null, old), old).toBe(look);
  });

  it("is the default when nothing is stored, or nothing known", () => {
    expect(readLook(null, null)).toBe(DEFAULT_LOOK);
    expect(readLook("", "")).toBe(DEFAULT_LOOK);
    expect(readLook("550", "sepia")).toBe(DEFAULT_LOOK);
  });

  it("keeps each chosen look, whatever an old tab writes beside it", () => {
    for (const look of LOOKS) for (const old of [null, "terracotta", "dark"]) expect(readLook(look, old)).toBe(look);
  });

  it("falls back to the old theme when the chosen look isn't one", () => expect(readLook("550-dim", "rose")).toBe("3350-light"));

  it("works as an inline script's source", () => {
    const f = new Function(`return (${readLook.toString()})`)() as typeof readLook;
    expect([f("797-dark", "terracotta"), f(null, "black"), f(null, null)]).toEqual(["797-dark", "797-dark", "937-light"]);
  });
});
