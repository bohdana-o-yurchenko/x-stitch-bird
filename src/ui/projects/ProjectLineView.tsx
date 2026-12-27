"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import { ListRow } from "../common/ListRow";
import { ProjectLine } from "../common/ProjectLine";
import { cx } from "../common/widgets";
import { projectHref } from "./projectHref";
import { projectStyles as shared } from "../common/projectStyles";
import type { ProjectFacts } from "./useProjectFacts";
import s from "./list.module.css";
import type { ProjectPicture } from "./useProjectPicture";

export type ItemDrag = Pick<HTMLAttributes<HTMLDivElement>, "draggable" | "onDragStart" | "onDragEnd" | "onDragOver" | "onDrop">;

/** What a row and a tile of the queue are given alike. */
export type QueueItem = {
  p: Project;
  pic: ProjectPicture;
  facts: ProjectFacts;
  /** Not grouped by status: it is said. */
  withStatus: boolean;
  flash: boolean;
  over: boolean;
  drag: ItemDrag;
  menu: ReactNode;
};

/** List: a row of its group — the place, the picture, the name, what is missing, how much is stitched, the days left. All of it opens it. */
export function ProjectLineView({ p, place, pic, facts, withStatus, flash, over, drag, menu }: QueueItem & { place: number | null | undefined }) {
  const t = useTranslations("projectsPage");
  const status = withStatus ? p.status : undefined;
  return (
    <ListRow className={cx(flash && shared.flash, over && s.dropBefore, p.status === "paused" && s.paused)} {...drag} style={{ viewTransitionName: `q-${p.id.slice(8)}` }} testId="project-item"
      href={projectHref(p)} name={p.name} label={t("openProject", { name: p.name })} src={pic.src} photo={pic.photo} place={place ?? null}
      line={<ProjectLine need={facts.need} status={status} rest={[p.maker, facts.enough, facts.days]} />}
      who={status || p.maker ? <ProjectLine status={status} rest={[p.maker]} /> : undefined}
      cells={[{ of: "need", value: <ProjectLine need={facts.need} rest={[facts.enough]} /> }]}
      share={facts.share} days={facts.days && <ProjectLine rest={[facts.days]} testId="days-left" />}
      grip={drag.draggable ? t("dragHint") : undefined} actions={menu} />
  );
}
