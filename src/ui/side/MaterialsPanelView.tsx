"use client";

import { PatternUsesForm } from "../threads/PatternUsesForm";
import { SavePreset } from "../threads/Presets";
import { Group, Section } from "./Section";
import type { MaterialsPanelVM } from "./useMaterialsPanel";

export function MaterialsPanelView({ now, change, locks, threadChoices, beadChoices, mine, presetSaved }: MaterialsPanelVM) {
  return (
    <Section id="materials">
      <Group testId="materials">
        <PatternUsesForm compact value={now} onChange={change} locks={locks} threadChoices={threadChoices} beadChoices={beadChoices}>
          <SavePreset uses={now} mine={mine} onSaved={presetSaved} />
        </PatternUsesForm>
      </Group>
    </Section>
  );
}
