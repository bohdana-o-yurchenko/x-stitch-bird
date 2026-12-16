"use client";

import { ThreadsAppView } from "./ThreadsAppView";
import { useColourPanel } from "./useColourPanel";
import { useInventoryList } from "./useInventoryList";
import { useOwnColourEdits } from "./useOwnColourEdits";

/**
 * Floss and Beads (SPEC §15.28, §15.57), signed in: a layout over the inventory hooks — its looks are `ThreadsAppView`.
 */
export default function ThreadsApp({ kind }: { kind: "thread" | "bead" }) {
  const parts = useInventoryList(kind);
  const panel = useColourPanel(kind, parts);
  const inv = { ...parts, ...panel, ...useOwnColourEdits(kind, parts, panel) };
  // signed out there is only the editor (SPEC §15.39)
  if (!inv.allowed) return null;
  return <ThreadsAppView kind={kind} inv={inv} />;
}
