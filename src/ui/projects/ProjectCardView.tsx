"use client";

import { useTranslations } from "next-intl";
import { cx } from "../common/widgets";
import { ProjectLine } from "../common/ProjectLine";
import { Tile } from "../common/Tiles";
import { projectHref } from "./projectHref";
import type { QueueItem } from "./ProjectLineView";
import s from "./list.module.css";
import { projectStyles as shared } from "../common/projectStyles";

/** Gallery: the picture, how much is stitched, the name; under it what is missing, the maker (its status when not grouped by it), the days left. */
export function ProjectCardView({ p, pic, facts, withStatus, flash, over, drag, menu }: QueueItem) {
  const t = useTranslations("projectsPage");
  return (
    <div className={cx(s.tileWrap, flash && shared.flash, over && s.dropBeforeTile)} {...drag} style={{ viewTransitionName: `q-${p.id.slice(8)}` }}>
      <Tile noDrag href={projectHref(p)} src={pic.src} photo={pic.photo} title={p.name} label={t("openProject", { name: p.name })} testId="project-item"
        share={facts.share}
        sub={<ProjectLine need={facts.need} status={withStatus ? p.status : undefined} rest={[facts.enough, !withStatus && p.maker, facts.days]} />}
        menu={menu} />
    </div>
  );
}
