"use client";

import { useTranslations } from "next-intl";
import type { PatternUses, UsesPreset } from "@/core/presets/presets";
import { showToast } from "../common/PageToast";
import { dropPreset, renamePreset, restorePreset, savePreset } from "@/editor/presetsLibrary";

/** What is done to one's own presets: the list after a rename or a drop, the preset a name makes (kept in the account too, signed in). */
export function usePresetEdits() {
  const t = useTranslations("patternUses");
  return {
    rename: (id: string, name: string): UsesPreset[] => renamePreset(id, name),
    drop: (id: string): UsesPreset[] => dropPreset(id),
    /** A drop with no question asked: the toast takes it back. */
    dropSaid: (id: string, mine: readonly UsesPreset[], onMine: (list: UsesPreset[]) => void) => {
      const was = mine.find((p) => p.id === id);
      onMine(dropPreset(id));
      if (was) showToast(t("deletedToast", { name: was.name }), async () => onMine(restorePreset(was)));
    },
    restore: (p: UsesPreset): UsesPreset[] => restorePreset(p),
    save: (name: string, uses: PatternUses): UsesPreset | null => savePreset(name, uses),
  };
}
