"use client";

import { ReferencesPanelView } from "./ReferencesPanelView";
import { useReferencesPanel } from "./useReferencesPanel";

/**
 * References (SPEC §15.15, §11.1, §15.32): the photos of the paper chart — images in floating windows first, then
 * the image behind the chart. Both are added from here; the windows are listed, shown or hidden, removed.
 */
export function ReferencesPanel() {
  const vm = useReferencesPanel();
  return <ReferencesPanelView {...vm} />;
}
