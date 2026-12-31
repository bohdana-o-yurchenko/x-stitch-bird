"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { GroupBy } from "@/core/projects/queueGroups";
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
  /** What the list is grouped by: the status is said where it isn't that. */
  by: GroupBy;
  flash: boolean;
  /** What is dragged would stand here: before this one, or after it. */
  over?: "before" | "after";
  /** This one is being dragged. */
  inHand: boolean;
  drag: ItemDrag;
  menu: ReactNode;
};

/** List: a row of its group — the place, the picture, the name, what is missing, how much is stitched, the days left. All of it opens it. */
export function ProjectLineView({ p, place, pic, facts, by, flash, over, inHand, drag, menu }: QueueItem & { place: number | null }) {
  const t = useTranslations("projectsPage");
  const maker = p.maker || t("noMaker");
  // under the name: the manufacturer (the status with its sign when grouped by manufacturer, in words by readiness); a
  // finished one's day
  const status = by === "maker" ? p.status : undefined;
  const who = by === "maker" ? [facts.finished] : [maker, by === "readiness" && t(`status_${p.status}`).toLocaleLowerCase(), facts.finished];
  // where all is there is the group's name, the row doesn't say it again
  const enough = by === "readiness" && !facts.need && p.status !== "wish" ? null : facts.enough;
  return (
    <ListRow className={cx(flash && shared.flash, over && s.drop, over === "after" && s.after)} held={inHand} {...drag} data-move={p.id} testId="project-item"
      href={projectHref(p)} name={p.name} label={t("openProject", { name: p.name })} src={pic.src} photo={pic.photo} place={place}
      line={<ProjectLine need={facts.need} status={status} rest={[...who, facts.coming, enough, facts.days]} />}
      who={<ProjectLine status={status} rest={who} />}
      cells={[{ of: "need", value: <ProjectLine need={facts.need} rest={[facts.coming, enough]} /> }]}
      share={facts.share} days={facts.days && <ProjectLine rest={[facts.days]} testId="days-left" />}
      grip={drag.draggable ? t("dragHint") : undefined} actions={menu} />
  );
}
