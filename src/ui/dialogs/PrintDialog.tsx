"use client";

import { PrintView } from "./PrintView";
import { usePrint } from "./usePrint";

/**
 * Print (SPEC §15.10c): a list of charts, each with its own colouring, size and keys; the pages around them; the
 * paper — and beside it the real pages. The file is planned (counted, not drawn) after each change and only the page
 * looked at is made, so even a 1000 × 1000 chart previews quickly. Download makes every page, with progress and Stop.
 */
export function PrintDialog({ onClose }: { onClose: () => void }) {
  return <PrintView {...usePrint(onClose)} />;
}
