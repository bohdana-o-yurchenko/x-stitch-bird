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
export function ProjectCardView({ p, pic, facts, by, flash, over, inHand, drag, menu }: QueueItem) {
  const t = useTranslations("projectsPage");
  const withStatus = by !== "status";
  return (
    <div className={cx(s.tileWrap, flash && shared.flash, over && s.dropBeforeTile, inHand && s.inHand)} {...drag} style={{ viewTransitionName: `q-${p.id.slice(8)}` }}>
      <Tile noDrag href={projectHref(p)} src={pic.src} photo={pic.photo} title={p.name} label={t("openProject", { name: p.name })} testId="project-item"
        share={facts.share}
        sub={<ProjectLine need={facts.need} status={withStatus ? p.status : undefined} rest={[facts.coming, facts.enough, !withStatus && p.maker, facts.finished, facts.days]} />}
        menu={menu} />
    </div>
  );
}
