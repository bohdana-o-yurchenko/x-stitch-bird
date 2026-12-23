"use client";

import type { PatternMeta } from "@/core/pattern/types";
import { InfoFieldsView, PatternInfoPanelView } from "./PatternInfoPanelView";
import { useInfoFields, usePatternInfoPanel } from "./usePatternInfoPanel";

/**
 * Pattern info (SPEC §15.1, §15.32): who made it and where it's from — the fields OXS carries first, then the app's
 * own. Each field is saved as you leave it. The name is changed in the header.
 */
export function PatternInfoPanel() {
  const { id, save } = usePatternInfoPanel();
  // a fresh form for each pattern
  return (
    <PatternInfoPanelView>
      <InfoFields key={id} save={save} />
    </PatternInfoPanelView>
  );
}

function InfoFields({ save }: { save: (m: PatternMeta) => void }) {
  const vm = useInfoFields(save);
  return <InfoFieldsView {...vm} />;
}
