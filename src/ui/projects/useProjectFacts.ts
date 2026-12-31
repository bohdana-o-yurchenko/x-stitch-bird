"use client";

import { useLocale, useTranslations } from "next-intl";
import { lacksOf, type ProjectPlan } from "@/core/projects/plan";
import { isOpen, type Project } from "@/core/projects/projects";
import { readiness } from "@/core/projects/readiness";
import { formatDate, formatNumber } from "../kit";
import type { LineFact } from "../common/ProjectLine";
import { useDaysLeft } from "./useDaysLeft";
import { useProgressOf } from "./useProgress";

/**
 * What the lists say of a project: what is missing (else that all is there, or what would be), what is on its way, the
 * days left, how much is stitched, the day it was finished.
 */
export function useProjectFacts(p: Project, plan: ProjectPlan | undefined) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const g = useProgressOf(p);
  // nothing logged yet, and how many there are is known: 0 % (not while the days still come); a finished one has no bar
  const share = g.share ?? (g.loaded && g.total ? 0 : null);
  const at = useDaysLeft(p)?.at;
  const lacks = lacksOf(plan), wish = p.status === "wish", known = isOpen(p.status) && !!plan && !!p.needs;
  const coming = known && !wish ? readiness(plan).coming : 0;
  const days: LineFact = at ? { text: t("daysLeftShort", { days: at.days }), title: t("forecastGuess", { days: at.days, n: formatNumber(at.perDay, locale), why: at.why }) } : null;
  return {
    need: known && lacks && !wish ? t("lacksN", { n: lacks }) : null,
    enough: known && (wish || !lacks) ? t(lacks ? "wouldLackN" : wish ? "wouldHave" : "allThere", { n: lacks }) : null,
    coming: coming ? t("comingShort", { n: coming }) : null,
    days,
    share: wish || p.status === "done" ? null : share,
    finished: p.status === "done" && p.finished ? formatDate(p.finished, "dayLong", locale) : null,
  };
}
export type ProjectFacts = ReturnType<typeof useProjectFacts>;
