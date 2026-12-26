"use client";

import { useTranslations } from "next-intl";
import { lacksOf, type ProjectPlan } from "@/core/projects/plan";
import { inFocus, isOpen, type Project } from "@/core/projects/projects";
import { Tag } from "../kit";
import { projectStyles as shared } from "../common/projectStyles";

/** How far (`progress`: the percent, as text), its status (`withStatus`: when not grouped by it) and what it lacks, as one line of chips. */
export function ProjectChipsView({ p, plan, withStatus, progress }: { p: Project; plan: ProjectPlan | undefined; withStatus?: boolean; progress: string | null }) {
  const t = useTranslations("projectsPage");
  const lacks = lacksOf(plan);
  const wish = p.status === "wish";
  return (
    <>
      {inFocus(p) && <Tag className={shared.starOn} aria-label={t("starred")}>★</Tag>}
      {progress !== null && p.status !== "wish" && <Tag title={t("progressTitle")}>{progress}</Tag>}
      {withStatus && <Tag tone={p.status === "active" ? "active" : "default"} faded={p.status === "done"}>{t(`status_${p.status}`)}</Tag>}
      {isOpen(p.status) && plan && p.needs && (lacks
        ? <Tag tone={wish ? "default" : "accent"} dashed={wish}>{t(wish ? "wouldLackN" : "lacksN", { n: lacks })}</Tag>
        : <Tag tone={wish ? "default" : "success"}>{t(wish ? "wouldHave" : "allThere")}</Tag>)}
    </>
  );
}
