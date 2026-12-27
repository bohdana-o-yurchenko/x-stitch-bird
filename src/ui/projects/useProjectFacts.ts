"use client";

import { useLocale, useTranslations } from "next-intl";
import { lacksOf, type ProjectPlan } from "@/core/projects/plan";
import { isOpen, type Project } from "@/core/projects/projects";
import { formatNumber } from "../kit";
import type { LineFact } from "../common/ProjectLine";
import { useDaysLeft } from "./useDaysLeft";
import { useProgressOf } from "./useProgress";

/** What the lists say of a project: what is missing (else that all is there, or what would be), the days left, how much is stitched. */
export function useProjectFacts(p: Project, plan: ProjectPlan | undefined) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const { share } = useProgressOf(p);
  const at = useDaysLeft(p)?.at;
  const lacks = lacksOf(plan), wish = p.status === "wish", known = isOpen(p.status) && !!plan && !!p.needs;
  const days: LineFact = at ? { text: t("daysLeftShort", { days: at.days }), title: t("forecastGuess", { days: at.days, n: formatNumber(at.perDay, locale), why: at.why }) } : null;
  return {
    need: known && lacks && !wish ? t("lacksN", { n: lacks }) : null,
    enough: known && (wish || !lacks) ? t(lacks ? "wouldLackN" : wish ? "wouldHave" : "allThere", { n: lacks }) : null,
    days,
    share: wish ? null : share,
  };
}
export type ProjectFacts = ReturnType<typeof useProjectFacts>;
