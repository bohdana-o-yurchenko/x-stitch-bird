"use client";

import { GridPanelView } from "./GridPanelView";
import { useGridPanel } from "./useGridPanel";

/**
 * Grid & size (SPEC §7.3, §15.32, §15.67): the design's size and, on fabric, the margins and what to cut (on a blank:
 * the holes it needs); the grid and everything that changes it; numbering. What it's stitched on is in Fabric.
 */
export function GridPanel() {
  const vm = useGridPanel();
  return <GridPanelView {...vm} />;
}
