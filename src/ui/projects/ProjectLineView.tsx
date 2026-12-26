"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import { cx } from "../common/widgets";
import { ListRow, listRowAboveClass } from "../common/ListRow";
import { NudgeView } from "./NudgeView";
import { projectHref } from "./projectHref";
import { projectStyles as shared } from "../common/projectStyles";
import s from "./list.module.css";

export type ItemDrag = Pick<HTMLAttributes<HTMLDivElement>, "draggable" | "onDragStart" | "onDragEnd" | "onDragOver" | "onDrop">;

/** List: a row in its group's card — the place, the picture, the name, the chips; ↑ ↓ and ⋯. All of it opens it. */
export function ProjectLineView({ p, place, pic, withStatus, flash, over, movable, first, last, onNudge, drag, chips, daysLeft, menu }: {
  p: Project;
  place: number | null | undefined;
  pic: { src: string | null; photo: boolean };
  withStatus: boolean;
  flash: boolean;
  over: boolean;
  movable: boolean;
  first: boolean;
  last: boolean;
  onNudge: (by: -1 | 1) => void;
  drag: ItemDrag;
  /** What it lacks, how far (connected parts). */
  chips: ReactNode;
  daysLeft: ReactNode;
  menu: ReactNode;
}) {
  const t = useTranslations("projectsPage");
  return (
    <ListRow className={cx(flash && shared.flash, over && s.dropBefore, p.status === "paused" && s.paused)} {...drag} style={{ viewTransitionName: `q-${p.id.slice(8)}` }} testId="project-item"
      href={projectHref(p)} name={p.name} label={t("openProject", { name: p.name })} src={pic.src} photo={pic.photo}
      lead={<>
        {movable && <span className={cx(s.handle, listRowAboveClass)} aria-hidden title={t("dragHint")}>⠿</span>}
        <span className={s.place}>{place ?? ""}</span>
      </>}
      facts={<>
        {p.maker && !withStatus && <span className={s.makerChip}>{p.maker}</span>}
        {chips}
        {daysLeft}
      </>}
      actions={<>
        {movable && <NudgeView name={p.name} first={first} last={last} onNudge={onNudge} />}
        {menu}
      </>} />
  );
}
