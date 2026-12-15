import { BUILT_IN_PRESETS, BUILT_IN_PRESET_IDS, sameUses, type PatternUses, type UsesPreset } from "@/core/presets/presets";

/** Which preset these settings are: "like" (its key kept), a built-in's or one of mine; null when none. */
export function presetOf(uses: PatternUses, mine: readonly UsesPreset[], like: boolean): string | null {
  if (like) return "like";
  return BUILT_IN_PRESET_IDS.find((id) => sameUses(BUILT_IN_PRESETS[id], uses)) ?? mine.find((p) => sameUses(p.uses, uses))?.id ?? null;
}
