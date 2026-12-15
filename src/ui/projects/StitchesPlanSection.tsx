"use client";

import type { Project } from "@/core/projects/projects";
import { StitchesPlanView } from "./StitchesPlanView";
import { useStitchesPlan } from "./useStitchesPlan";

/** How long all its crosses would take — under a project's picture. */
export function StitchesPlanSection({ p, className }: { p: Project; className?: string }) {
  const plan = useStitchesPlan(p);
  return plan ? <StitchesPlanView plan={plan} className={className} /> : null;
}
