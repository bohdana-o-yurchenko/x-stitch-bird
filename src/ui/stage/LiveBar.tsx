"use client";

import { LiveBarView } from "./LiveBarView";
import { useLiveBar } from "./useLiveBar";

/**
 * Another window edits the open pattern (SPEC §15.34): this one follows it, and can take over — said plainly, across
 * the top of the chart, hard to miss. Taking over, a spinning wheel while the other window saves its last changes. A
 * try to change something here makes the bar wave.
 */
export function LiveBar() {
  const { shown, ...vm } = useLiveBar();
  return shown ? <LiveBarView {...vm} /> : null;
}
