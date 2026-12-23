"use client";

import { MatchBarView } from "./StageControlsView";
import { useMatchBar } from "./useMatchBar";

export function MatchBar() {
  const vm = useMatchBar();
  return vm && <MatchBarView {...vm} />;
}
