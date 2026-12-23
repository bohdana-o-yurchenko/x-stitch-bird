"use client";

import { StatsView } from "./StatsView";
import { useStatsPage } from "./useStatsPage";

/**
 * Feature usage (SPEC §15.55), for admins: how often each button and shortcut was used, summed over everyone —
 * all time or a range of days, everyone or signed in / signed out only. For anyone else there is no such page.
 */
export default function StatsApp() {
  const vm = useStatsPage();
  if (!vm.shown) return null;
  return <StatsView {...vm} />;
}
