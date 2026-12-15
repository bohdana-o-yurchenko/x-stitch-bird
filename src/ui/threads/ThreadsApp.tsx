"use client";

import { ThreadsAppView } from "./ThreadsAppView";
import { useInventoryPage } from "./useInventoryPage";

/**
 * Floss and Beads (SPEC §15.28, §15.57), signed in: a layout over `useInventoryPage` — its looks are `ThreadsAppView`.
 */
export default function ThreadsApp({ kind }: { kind: "thread" | "bead" }) {
  const inv = useInventoryPage(kind);
  // signed out there is only the editor (SPEC §15.39)
  if (!inv.allowed) return null;
  return <ThreadsAppView kind={kind} inv={inv} />;
}
