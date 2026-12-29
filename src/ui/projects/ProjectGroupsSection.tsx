"use client";

import type { DragEvent } from "react";
import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import type { StashItem } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Celebration } from "./Celebration";
import { liftOf } from "./dragImage";
import { ProjectMenuSection } from "./ProjectMenuSection";
import { useProjectPicture } from "./useProjectPicture";
import { ProjectCardView } from "./ProjectCardView";
import { ProjectGroupsView } from "./ProjectGroupsView";
import { ProjectLineView, type ItemDrag } from "./ProjectLineView";
import type { GroupBy, View } from "@/core/projects/queueGroups";
import { useProjectFacts } from "./useProjectFacts";
import { useDragNames } from "./useDragNames";
import { useProjectGroups } from "./useProjectGroups";

type ItemProps = {
  by: GroupBy;
  flash: boolean;
  over: boolean;
  inHand: boolean;
  movable: boolean;
  first: boolean;
  last: boolean;
  onNudge: (by: -1 | 1) => void;
  drag: ItemDrag;
};

/** Every project in groups, as cards or rows. */
export function ProjectGroupsSection({ lib, list, plans, patternOf, patterns, stash, view, by, canEdit, searching, onNotice }: {
  lib: Library;
  list: Project[];
  plans: ReadonlyMap<string, ProjectPlan>;
  patternOf: (p: Project) => PatternSummary | undefined;
  patterns: PatternSummary[] | null;
  stash: StashItem[];
  view: View;
  by: GroupBy;
  canEdit: boolean;
  /** Something is searched for: closed groups are shown open. */
  searching: boolean;
  onNotice: (t: string) => void;
}) {
  const q = useProjectGroups({ list, plans, stash, by, canEdit, searching });
  const listRef = useDragNames(!!q.dragging);
  const done = q.celebrating && list.find((p) => p.id === q.celebrating!.id);
  const item = (p: Project, i: number, items: Project[], movable: boolean) => {
    const base = q.itemProps(p, i, items, movable);
    const { onDragStart } = base.drag;
    const drag = onDragStart ? { ...base.drag, onDragStart: (e: DragEvent<HTMLDivElement>) => { liftOf(e, p.name); onDragStart(e); } } : base.drag;
    const props = { ...base, drag, lib, p, plan: plans.get(p.id), pattern: patternOf(p), patterns, canEdit, onNotice };
    return view === "list" ? <ProjectLineSection key={p.id} {...props} /> : <ProjectCardSection key={p.id} {...props} />;
  };
  return <ProjectGroupsView q={q} listRef={listRef} view={view} by={by} item={item}
    dialogs={done && <Celebrating lib={lib} p={done} plan={q.celebrating!.plan} pattern={patternOf(done)} onClose={q.closeCelebration} />} />;
}

/** A project just finished from the list: the congratulations, with its picture. */
function Celebrating({ lib, p, plan, pattern, onClose }: { lib: Library; p: Project; plan?: ProjectPlan; pattern: PatternSummary | undefined; onClose: () => void }) {
  return <Celebration p={p} plan={plan} picture={useProjectPicture(lib, p, pattern)} onClose={onClose} />;
}

type SectionProps = ItemProps & { lib: Library; p: Project; plan: ProjectPlan | undefined; pattern: PatternSummary | undefined; patterns: PatternSummary[] | null; canEdit: boolean; onNotice: (t: string) => void };

/** What both looks are given: its picture, what is said of it, ⋯ with the moves in the queue (dragging does the same). */
function useItem({ lib, p, plan, pattern, patterns, canEdit, onNotice, movable, first, last, onNudge, ...item }: SectionProps) {
  return {
    ...item, p, pic: useProjectPicture(lib, p, pattern), facts: useProjectFacts(p, plan),
    menu: <ProjectMenuSection project={p} canEdit={canEdit} onNotice={onNotice} lib={lib} patterns={patterns} withFocus move={movable && !(first && last) ? { first, last, by: onNudge } : undefined} />,
  };
}

// a place in the queue is said where the queue is what's shown
const ProjectLineSection = (props: SectionProps) => <ProjectLineView {...useItem(props)} place={props.by === "status" ? (props.plan?.place ?? null) : undefined} />;
const ProjectCardSection = (props: SectionProps) => <ProjectCardView {...useItem(props)} />;
