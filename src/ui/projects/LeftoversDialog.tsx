"use client";

import type { ProjectPlan } from "@/core/projects/plan";
import { LeftoversView } from "./LeftoversView";
import { useLeftovers } from "./useLeftovers";

/**
 * What's left of a finished project's kit (SPEC §15.107): one row per floss or bead colour taken from the kit, how much
 * is left (0: nothing) — added to the stash. Opened from the congratulations; the project is already finished.
 */
export function LeftoversDialog({ plan, onClose }: { plan: ProjectPlan; onClose: () => void }) {
  return <LeftoversView onClose={onClose} {...useLeftovers(plan)} />;
}
