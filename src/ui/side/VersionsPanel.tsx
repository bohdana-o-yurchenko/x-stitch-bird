"use client";

import { useVersionsPanel } from "./useVersionsPanel";
import { VersionsPanelView } from "./VersionsPanelView";

/** Versions (SPEC §15.7, §15.17, §15.32): the time spent on the pattern, then its automatic copies, newest first, each with Restore. */
export function VersionsPanel() {
  const vm = useVersionsPanel();
  return <VersionsPanelView {...vm} />;
}
