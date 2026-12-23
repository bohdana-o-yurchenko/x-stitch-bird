"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";
import type { PatternUses } from "@/core/presets/presets";
import { savedPresets } from "@/editor/presetsLibrary";
import { brandChoices, locksOf, usesOf } from "@/core/pattern/uses";
import { PatternUsesForm } from "../threads/PatternUsesForm";
import { SavePreset } from "../threads/Presets";
import { Section } from "./Section";

/**
 * This pattern uses (SPEC §15.63): the same form as the New dialog — its materials and stitches — in the side panel's
 * flat density, changed here at any time; what the pattern already has stays on. Save as preset keeps it for new patterns (SPEC §15.64).
 */
export function MaterialsPanel() {
  const t = useTranslations("materials");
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
  return (
    <Section id="materials" title={t("heading")}>
      <div data-testid="materials">
        <PatternUsesForm compact value={now} onChange={change} locks={locksOf(p)} threadChoices={choices.threads} beadChoices={choices.beads}>
          <SavePreset uses={now} mine={mine} onSaved={(p) => {
            saved((n) => n + 1);
            ed.toast("patternUses.presetSaved", { name: p.name });
          }} />
        </PatternUsesForm>
      </div>
    </Section>
  );
}
