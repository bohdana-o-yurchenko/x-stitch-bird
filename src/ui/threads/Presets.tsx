"use client";

import { MAX_PRESETS, type PatternUses, type UsesPreset } from "@/core/presets/presets";
import { presetOf } from "./presetOf";
import { PresetListView, SavePresetView } from "./PresetsView";
import { usePresetEdits } from "./usePresetEdits";

export { presetOf } from "./presetOf";

/** The list: a radio row each; picking one sets the form. */
export function PresetList({ picked, mine, like, onPick, onMine }: {
  picked: string | null;
  mine: readonly UsesPreset[];
  /** Like this pattern is offered (a pattern is open). */
  like: boolean;
  onPick: (id: string) => void;
  onMine: (list: UsesPreset[]) => void;
}) {
  const edits = usePresetEdits();
  return <PresetListView picked={picked} mine={mine} like={like} onPick={onPick} onRename={(id, name) => onMine(edits.rename(id, name))} onDrop={(id) => edits.dropSaid(id, mine, onMine)} />;
}

/** Save as preset…: a name typed in place, then kept (in the account too, signed in). */
export function SavePreset({ uses, mine, onSaved }: {
  uses: PatternUses;
  mine: readonly UsesPreset[];
  onSaved: (p: UsesPreset, list: UsesPreset[]) => void;
}) {
  const edits = usePresetEdits();
  return <SavePresetView already={presetOf(uses, mine, false) !== null} full={mine.length >= MAX_PRESETS}
    onSave={(name) => {
      const p = edits.save(name, uses);
      if (p) onSaved(p, [...mine, p]);
    }} />;
}
