"use client";

import type { ReactNode } from "react";
import { ChecksPanel } from "./ChecksPanel";
import { FabricPanel } from "./FabricPanel";
import { GridPanel } from "./GridPanel";
import { MaterialsPanel } from "./MaterialsPanel";
import { PatternInfoPanel } from "./PatternInfoPanel";
import { ReferencesPanel } from "./ReferencesPanel";
import { SidePanelView } from "./SidePanelView";
import { TotalsPanel } from "./TotalsPanel";
import { useSidePanel } from "./useSidePanel";
import { VersionsPanel } from "./VersionsPanel";

/**
 * The side panel (SPEC §15.32): "Drawing with" and the key, then one section, chosen in the bar along the bottom —
 * the key keeps plenty of room. The section folds under its header; unfolded, its height is set with the handle
 * above it and its content scrolls inside. The key list takes the rest. Which section, folded or not, and its height
 * are remembered in this browser. While a key entry is added or edited, its form takes the panel.
 */
export function SidePanel() {
  const vm = useSidePanel();
  const panels: Record<string, ReactNode> = {
    references: <ReferencesPanel />,
    checks: <ChecksPanel />,
    totals: <TotalsPanel />,
    fabric: <FabricPanel />,
    grid: <GridPanel />,
    materials: <MaterialsPanel />,
    info: <PatternInfoPanel />,
    versions: <VersionsPanel />,
  };
  return <SidePanelView {...vm} panels={panels} />;
}
