"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import { ProjectLine } from "../common/ProjectLine";
import { TopCard } from "../common/Tiles";
import { formatNumber } from "../kit";
import { projectHref } from "./projectHref";
import type { ProjectFacts } from "./useProjectFacts";
import type { ProjectPicture } from "./useProjectPicture";

/** A project in focus: what is missing and the days left, how much is stitched, today's crosses and ⋯. */
export function FocusCardView({ p, pic, facts, done, total, action, menu }: {
  p: Project;
  pic: ProjectPicture;
  facts: ProjectFacts;
  done: number;
  total: number | null;
  /** The button of today's crosses with its panel (none without Pro), ⋯ (connected parts). */
  action: ReactNode;
  menu: ReactNode;
}) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const n = (x: number) => formatNumber(x, locale);
  return (
    <TopCard slim href={projectHref(p)} src={pic.src} photo={pic.photo} title={p.name} label={t("openProject", { name: p.name })} testId="focus-card"
      line={<><ProjectLine cut need={facts.need} rest={[facts.enough]} />{facts.days && <ProjectLine rest={[facts.days]} />}</>}
      share={facts.share} done={total ? t("doneOf", { done: n(done), total: n(total) }) : done ? t("doneN", { done: n(done) }) : t("notStarted")}
      action={action} menu={menu} />
  );
}
