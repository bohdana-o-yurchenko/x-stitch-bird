"use client";

import { LiveConflictView } from "./LiveConflictView";
import { useLiveConflict, type LiveConflictProps } from "./useLiveConflict";

/**
 * Changed here and elsewhere since the same revision (SPEC §15.34): go on with one; the other is kept in Versions.
 * Nothing closes it but a choice — a change can't be left half-settled.
 */
export function LiveConflictDialog(props: LiveConflictProps) {
  return <LiveConflictView {...useLiveConflict(props)} />;
}
