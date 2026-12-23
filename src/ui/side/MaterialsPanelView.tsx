"use client";

import { useTranslations } from "next-intl";
import { PatternUsesForm } from "../threads/PatternUsesForm";
import { SavePreset } from "../threads/Presets";
import { Section } from "./Section";
import type { MaterialsPanelVM } from "./useMaterialsPanel";

export function MaterialsPanelView({ now, change, locks, threadChoices, beadChoices, mine, presetSaved }: MaterialsPanelVM) {
  const t = useTranslations("materials");
  return (
    <Section id="materials" title={t("heading")}>
      <div data-testid="materials">
        <PatternUsesForm compact value={now} onChange={change} locks={locks} threadChoices={threadChoices} beadChoices={beadChoices}>
          <SavePreset uses={now} mine={mine} onSaved={presetSaved} />
        </PatternUsesForm>
      </div>
    </Section>
  );
}
