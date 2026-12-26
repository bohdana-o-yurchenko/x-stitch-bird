import { describe, expect, it } from "vitest";
import { shareColours } from "./palette";

const css: Record<string, string> = { "--bg": " #fff0f5 ", "--ink": "#201018", "--accent": "#c00060" };
const read = (name: string) => css[name] ?? "";

describe("the share picture's colours", () => {
  it("takes a light theme's own, the default for what it lacks", () => {
    expect(shareColours("3350-light", read)).toEqual({ paper: "#fff0f5", ink: "#201018", muted: "#535c42", line: "#c4cca7", accent: "#c00060" });
  });

  it("is light whatever the dark theme says", () => {
    for (const theme of ["550-dark", "797-dark"]) expect(shareColours(theme, read).paper).toBe("#f6f9ec");
  });
});
