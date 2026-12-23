"use client";

import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import type { StashItem } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { DaysLeftSection } from "./DaysLeftSection";
import { Celebration } from "./Celebration";
import { NeedsDotView } from "./NeedsDotView";
import { ProjectChipsSection } from "./ProjectChipsSection";
import { ProjectMenuSection } from "./ProjectMenuSection";
import { useProjectPicture } from "./useProjectPicture";
import { ProjectCardView } from "./ProjectCardView";
import { ProjectGroupsView } from "./ProjectGroupsView";
import { ProjectLineView, type ItemDrag } from "./ProjectLineView";
import type { GroupBy, View } from "@/core/projects/queueGroups";
import s from "./projects.module.css";
import { useProgressOf } from "./useProgress";
import { useProjectGroups } from "./useProjectGroups";

type ItemProps = {
  withStatus: boolean;
  flash: boolean;
  over: boolean;
  movable: boolean;
  first: boolean;
  last: boolean;
  onNudge: (by: -1 | 1) => void;
  drag: ItemDrag;
};

/** Every project in groups, as cards or rows. */
export function ProjectGroupsSection({ lib, list, plans, patternOf, patterns, stash, view, by, canEdit, onNotice }: {
  lib: Library;
  list: Project[];
  plans: ReadonlyMap<string, ProjectPlan>;
  patternOf: (p: Project) => PatternSummary | undefined;
  patterns: PatternSummary[] | null;
  stash: StashItem[];
  view: View;
  by: GroupBy;
  canEdit: boolean;
  onNotice: (t: string) => void;
}) {
  const q = useProjectGroups({ list, plans, stash, by, canEdit });
  const done = q.celebrating && list.find((p) => p.id === q.celebrating!.id);
  const item = (p: Project, i: number, items: Project[], movable: boolean) => {
    const props = { ...q.itemProps(p, i, items, movable), lib, p, plan: plans.get(p.id), pattern: patternOf(p), patterns, canEdit, onNotice };
    return view === "list" ? <ProjectLineSection key={p.id} {...props} /> : <ProjectCardSection key={p.id} {...props} />;
  };
  return <ProjectGroupsView q={q} list={list} view={view} by={by} item={item}
    dialogs={done && <Celebrating lib={lib} p={done} plan={q.celebrating!.plan} pattern={patternOf(done)} onClose={q.closeCelebration} />} />;
}

/** A project just finished from the list: the congratulations, with its picture. */
function Celebrating({ lib, p, plan, pattern, onClose }: { lib: Library; p: Project; plan?: ProjectPlan; pattern: PatternSummary | undefined; onClose: () => void }) {
  return <Celebration p={p} plan={plan} picture={useProjectPicture(lib, p, pattern)} onClose={onClose} />;
}

type SectionProps = ItemProps & { lib: Library; p: Project; plan: ProjectPlan | undefined; pattern: PatternSummary | undefined; patterns: PatternSummary[] | null; canEdit: boolean; onNotice: (t: string) => void };

function ProjectLineSection({ lib, p, plan, pattern, patterns, canEdit, onNotice, ...item }: SectionProps) {
  const pic = useProjectPicture(lib, p, pattern);
  return <ProjectLineView p={p} place={plan?.place} pic={pic} {...item}
    chips={<ProjectChipsSection p={p} plan={plan} withStatus={item.withStatus} />} daysLeft={<DaysLeftSection p={p} className={s.daysLeft} />}
    menu={<ProjectMenuSection project={p} canEdit={canEdit} onNotice={onNotice} lib={lib} patterns={patterns} />} />;
}

function ProjectCardSection({ lib, p, plan, pattern, patterns, canEdit, onNotice, ...item }: SectionProps) {
  const pic = useProjectPicture(lib, p, pattern);
  const { share } = useProgressOf(p);
  const stitched = share !== null && share > 0 && p.status !== "wish" ? share : null;
  return <ProjectCardView p={p} pic={pic} stitched={stitched} {...item}
    needs={<NeedsDotView p={p} plan={plan} />} daysLeft={<DaysLeftSection p={p} className={s.daysLeft} />}
    menu={<ProjectMenuSection project={p} canEdit={canEdit} onNotice={onNotice} lib={lib} patterns={patterns} />} />;
}
