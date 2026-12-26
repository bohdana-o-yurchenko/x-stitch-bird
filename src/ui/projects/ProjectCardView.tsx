"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import { cx } from "../common/widgets";
import { Tile } from "../common/Tiles";
import { NudgeView } from "./NudgeView";
import type { ItemDrag } from "./ProjectLineView";
import { projectHref } from "./projectHref";
import { percent } from "./progressFormat";
import s from "./list.module.css";
import { projectStyles as shared } from "../common/projectStyles";

/**
 * Gallery: the picture (a thin bar of how far, once anything is stitched), the name; under it what it lacks as a dot,
 * the maker (its status when not grouped by it) and the days left; ↑ ↓ on hover.
 */
export function ProjectCardView({ p, pic, stitched, withStatus, flash, over, movable, first, last, onNudge, drag, needs, daysLeft, menu }: {
  p: Project;
  pic: { src: string | null; photo: boolean };
  /** How far, once anything is stitched. */
  stitched: number | null;
  withStatus: boolean;
  flash: boolean;
  over: boolean;
  movable: boolean;
  first: boolean;
  last: boolean;
  onNudge: (by: -1 | 1) => void;
  drag: ItemDrag;
  /** What it lacks, as a dot; the days left; the ⋯ (connected parts). */
  needs: ReactNode;
  daysLeft: ReactNode;
  menu: ReactNode;
}) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const second = withStatus ? t(`status_${p.status}`) : p.maker;
  return (
    <div className={cx(s.tileWrap, flash && shared.flash, over && s.dropBeforeTile)} {...drag} style={{ viewTransitionName: `q-${p.id.slice(8)}` }}>
      <Tile noDrag href={projectHref(p)} src={pic.src} photo={pic.photo} title={p.name} label={t("openProject", { name: p.name })} testId="project-item"
        bar={stitched} barLabel={stitched !== null ? `${t("progressTitle")}: ${percent(stitched, locale)}` : undefined}
        sub={<span className={s.tileChips}>{needs}{second && <span className={s.tileMaker} title={second}>{second}</span>}{daysLeft}</span>}
        menu={<>
          {movable && <NudgeView name={p.name} first={first} last={last} onNudge={onNudge} />}
          {menu}
        </>} />
    </div>
  );
}
