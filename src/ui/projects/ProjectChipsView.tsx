"use client";

import { useTranslations } from "next-intl";
import { lacksOf, type ProjectPlan } from "@/core/projects/plan";
import { inFocus, isOpen, type Project } from "@/core/projects/projects";
import { Icon, Tag } from "../kit";

/** How far (`progress`: the percent, as text), its status (`withStatus`: when not grouped by it) and what it lacks, as one line of chips. */
export function ProjectChipsView({ p, plan, withStatus, progress }: { p: Project; plan: ProjectPlan | undefined; withStatus?: boolean; progress: string | null }) {
  const t = useTranslations("projectsPage");
  const lacks = lacksOf(plan);
  const wish = p.status === "wish";
  return (
    <>
      {inFocus(p) && <Tag tone="accent" aria-label={t("starred")}><Icon name="star" size="sm" on /></Tag>}
      {progress !== null && p.status !== "wish" && <Tag title={t("progressTitle")}>{progress}</Tag>}
      {withStatus && <Tag tone={p.status === "active" ? "accent" : p.status === "done" ? "success" : "default"}>{t(`status_${p.status}`)}</Tag>}
      {isOpen(p.status) && plan && p.needs && (lacks
        ? <Tag tone={wish ? "default" : "accent"}>{t(wish ? "wouldLackN" : "lacksN", { n: lacks })}</Tag>
        : <Tag tone={wish ? "default" : "success"}>{t(wish ? "wouldHave" : "allThere")}</Tag>)}
    </>
  );
}
