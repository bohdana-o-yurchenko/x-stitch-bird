"use client";

import { ChecksPanelView } from "./ChecksPanelView";
import { useChecksPanel } from "./useChecksPanel";

/**
 * Chart checks (SPEC §15.4): choose checks (all opt-in, remembered), run them on demand, and step through what they
 * found, grouped by check. The chart centres on a finding and rings it; the editor keeps the results for the session.
 */
export function ChecksPanel() {
  const vm = useChecksPanel();
  return <ChecksPanelView {...vm} />;
}
