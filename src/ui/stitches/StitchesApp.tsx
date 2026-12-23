"use client";

import { StitchesView } from "./StitchesView";
import { useStitchesPage } from "./useStitchesPage";

/**
 * Special stitches (`/stitches`, SPEC §15.62), laid out as Floss and Beads: the quick filters on the left (only your
 * own, only those your patterns use), the stitches as charts in the middle, the one picked in a panel beside them
 * (a sheet on a narrow screen): large, numbered, played; its steps; the patterns that use it. Your own — the
 * account's when signed in, this browser's when not — are drawn, changed, copied and deleted here.
 */
export default function StitchesApp() {
  const vm = useStitchesPage();
  return <StitchesView {...vm} />;
}
