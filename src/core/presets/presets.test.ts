import { describe, expect, it } from "vitest";
import { BUILT_IN_PRESETS, cleanPreset, cleanUses, sameUses } from "./presets";

const mine = { id: "own:a", name: "Beaded", uses: { ...BUILT_IN_PRESETS.simple, materials: { ...BUILT_IN_PRESETS.simple.materials, noBeads: false, beadBrands: ["Mill Hill"], onlyBeadBrand: true } } };

describe("presets (SPEC §15.64)", () => {
  it("a clean preset of one's own reads as it is", () => {
    expect(cleanPreset(mine)).toEqual(mine);
    expect(cleanPreset({ ...mine, name: "  Beaded  " })?.name).toBe("Beaded");
  });

  it("anything else is refused: a built-in's id, no name, a broken setting, an empty or odd brand list", () => {
    for (const bad of [{ ...mine, id: "simple" }, { ...mine, name: " " }, { ...mine, uses: { ...mine.uses, knots: "yes" } },
      { ...mine, uses: { ...mine.uses, materials: { ...mine.uses.materials, brands: [] } } },
      { ...mine, uses: { ...mine.uses, materials: { ...mine.uses.materials, brands: ["DMC", "DMC"] } } },
      { ...mine, uses: { ...mine.uses, materials: { ...mine.uses.materials, brands: [3] } } }, null, "x"])
      expect(cleanPreset(bad)).toBeNull();
    expect(cleanUses({ knots: true })).toBeNull();
  });

  it("a preset saved before backstitch could be off has it on", () => {
    const old: Record<string, unknown> = { ...mine.uses };
    delete old.back;
    expect(cleanPreset({ ...mine, uses: old })?.uses.back).toBe(true);
  });

  it("the same settings: beads' brands don't count with no beads", () => {
    const off = { ...BUILT_IN_PRESETS.simple, materials: { ...BUILT_IN_PRESETS.simple.materials, beadBrands: ["Toho"] } };
    expect(sameUses(off, BUILT_IN_PRESETS.simple)).toBe(true);
    expect(sameUses(mine.uses, BUILT_IN_PRESETS.simple)).toBe(false);
  });
});
