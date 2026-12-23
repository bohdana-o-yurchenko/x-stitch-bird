"use client";

import { MaterialsPanelView } from "./MaterialsPanelView";
import { useMaterialsPanel } from "./useMaterialsPanel";

/**
 * This pattern uses (SPEC §15.63): the same form as the New dialog — its materials and stitches — in the side panel's
 * flat density, changed here at any time; what the pattern already has stays on. Save as preset keeps it for new patterns (SPEC §15.64).
 */
export function MaterialsPanel() {
  const vm = useMaterialsPanel();
  return <MaterialsPanelView {...vm} />;
}
