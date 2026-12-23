"use client";

import { StraightenView } from "./StraightenView";
import { useStraighten } from "./useStraighten";

/**
 * Straighten a photo of a paper chart (SPEC §15.15): drag the 4 corners onto the corners of the chart's grid on the
 * photo; the predicted grid is drawn over it, a loupe magnifies the corner being dragged, arrow keys nudge it.
 */
export function StraightenDialog({ onClose }: { onClose: () => void }) {
  const vm = useStraighten(onClose);
  return vm.start ? <StraightenView {...vm} onClose={onClose} /> : null;
}
