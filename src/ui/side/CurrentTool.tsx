"use client";

import { CurrentToolView } from "./CurrentToolView";
import { useCurrentTool } from "./useCurrentTool";

/** "Drawing with" card at the top of the side panel (SPEC §4.4). */
export function CurrentTool() {
  const vm = useCurrentTool();
  return <CurrentToolView {...vm} />;
}
