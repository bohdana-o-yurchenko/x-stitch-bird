"use client";

import type { Project } from "@/core/projects/projects";
import { DaysLeftView } from "./DaysLeftView";
import { useDaysLeft } from "./useDaysLeft";

/** *≈ N days* on the lists' cards. */
export function DaysLeftSection({ p, className }: { p: Project; className?: string }) {
  const d = useDaysLeft(p);
  return d ? <DaysLeftView at={d.at} className={className} /> : null;
}
