"use client";

import { useLocale } from "next-intl";
import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import { ProjectChipsView } from "./ProjectChipsView";
import { percent, useProgressOf } from "./useProgress";

/** How far, its status and what it lacks, as one line of chips. */
export function ProjectChipsSection({ p, plan, withStatus }: { p: Project; plan: ProjectPlan | undefined; withStatus?: boolean }) {
  const locale = useLocale();
  const progress = useProgressOf(p);
  return <ProjectChipsView p={p} plan={plan} withStatus={withStatus} progress={progress.share !== null ? percent(progress.share, locale) : null} />;
}
