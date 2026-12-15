"use client";

import type { PatternUses, UsesPreset } from "@/core/presets/presets";
import { dropPreset, renamePreset, savePreset } from "@/editor/presetsLibrary";

/** What is done to one's own presets: the list after a rename or a drop, the preset a name makes (kept in the account too, signed in). */
export function usePresetEdits() {
  return {
    rename: (id: string, name: string): UsesPreset[] => renamePreset(id, name),
    drop: (id: string): UsesPreset[] => dropPreset(id),
    save: (name: string, uses: PatternUses): UsesPreset | null => savePreset(name, uses),
  };
}
