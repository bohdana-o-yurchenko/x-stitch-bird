import { describe, expect, it } from "vitest";
import { shareColours } from "./palette";

const css: Record<string, string> = { "--bg": " #fff0f5 ", "--ink": "#201018", "--accent": "#c00060" };
const read = (name: string) => css[name] ?? "";

describe("the share picture's colours", () => {
  it("takes a light theme's own, the default for what it lacks", () => {
    expect(shareColours("rose", read)).toEqual({ paper: "#fff0f5", ink: "#201018", muted: "#7a7064", line: "#e2d9ca", accent: "#c00060" });
  });

  it("is light whatever the dark theme says", () => {
    for (const theme of ["dark", "black"]) expect(shareColours(theme, read).paper).toBe("#f4efe6");
  });
});
