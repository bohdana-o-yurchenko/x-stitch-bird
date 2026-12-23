"use client";

import { useState } from "react";
import { brandChoices, locksOf, usesOf } from "@/core/pattern/uses";
import type { PatternUses, UsesPreset } from "@/core/presets/presets";
import { savedPresets } from "@/editor/presetsLibrary";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";

/** What the open pattern uses, what of it can't be switched off, and changing it. */
export function useMaterialsPanel() {
  const run = useCommand();
  // what it uses lives with the key: drawn again when the key changes, not on every stroke (the fabric: as it's set)
  const ed = useEditor();
  useEditorState((st) => st.keyRevision);
  useEditorState((st) => `${st.doc.base}|${st.doc.count}|${st.doc.fabric}`);
  const p = useEditorState((st) => st.doc);
  const inventory = useEditorState((st) => st.inventory);
  const choices = brandChoices(p, inventory);
  // read fresh each time: presets saved or deleted in the New dialog count here too
  const [, saved] = useState(0);
  const mine = savedPresets();
  const now = usesOf(p);
  const change = (v: PatternUses) => {
    if (v.back !== now.back) run("pattern.setBack", v.back);
    if (v.knots !== now.knots) run("pattern.setKnots", v.knots);
    if (v.partials !== now.partials) run("pattern.setPartials", v.partials);
    if (v.specials !== now.specials) run("specials.setEnabled", v.specials);
    if (v.materials !== now.materials) run("pattern.setMaterials", v.materials);
    if (v.fabric !== now.fabric) run("pattern.setFabric", { base: v.fabric.base, count: v.fabric.count, fabric: v.fabric.colour });
  };
  const presetSaved = (preset: UsesPreset) => {
    saved((n) => n + 1);
    ed.toast("patternUses.presetSaved", { name: preset.name });
  };
  return { now, change, locks: locksOf(p), threadChoices: choices.threads, beadChoices: choices.beads, mine, presetSaved };
}

export type MaterialsPanelVM = ReturnType<typeof useMaterialsPanel>;
