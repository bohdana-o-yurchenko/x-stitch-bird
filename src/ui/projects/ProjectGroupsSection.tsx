"use client";

import type { DragEvent } from "react";
import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Celebration } from "./Celebration";
import { liftOf } from "./dragImage";
import { ProjectMenuSection } from "./ProjectMenuSection";
import { useProjectPicture } from "./useProjectPicture";
import { ProjectCardView } from "./ProjectCardView";
import { ProjectGroupsView } from "./ProjectGroupsView";
import { ProjectLineView, type ItemDrag } from "./ProjectLineView";
import type { View } from "@/core/projects/queueGroups";
import { useProjectFacts } from "./useProjectFacts";
import type { useProjectGroups } from "./useProjectGroups";

type Groups = ReturnType<typeof useProjectGroups>;
type ItemProps = Omit<ReturnType<Groups["itemProps"]>, "drag"> & { drag: ItemDrag };

/** Every project in groups, as cards or rows. */
export function ProjectGroupsSection({ lib, q, list, plans, patternOf, patterns, view, by, only, canEdit, onNotice }: {
  lib: Library;
  /** The groups, and what is dragged between them (useProjectGroups; the statuses at the left take from it too). */
  q: Groups;
  list: Project[];
  plans: ReadonlyMap<string, ProjectPlan>;
  patternOf: (p: Project) => PatternSummary | undefined;
  patterns: PatternSummary[] | null;
  view: View;
  by: ItemProps["by"];
  only: boolean;
  canEdit: boolean;
  onNotice: (t: string) => void;
}) {
  const done = q.celebrating && list.find((p) => p.id === q.celebrating!.id);
  const item = (p: Project, i: number, items: Project[]) => {
    const base = q.itemProps(p, i, items);
    const { onDragStart } = base.drag;
    const drag = onDragStart ? { ...base.drag, onDragStart: (e: DragEvent<HTMLDivElement>) => { liftOf(e, p.name); onDragStart(e); } } : base.drag;
    const props = { ...base, drag, lib, p, plan: plans.get(p.id), pattern: patternOf(p), patterns, canEdit, onNotice };
    return view === "list" ? <ProjectLineSection key={p.id} {...props} /> : <ProjectCardSection key={p.id} {...props} />;
  };
  return <ProjectGroupsView q={q} view={view} by={by} only={only} item={item}
    dialogs={done && <Celebrating lib={lib} p={done} plan={q.celebrating!.plan} pattern={patternOf(done)} onClose={q.closeCelebration} />} />;
}

/** A project just finished from the list: the congratulations, with its picture. */
function Celebrating({ lib, p, plan, pattern, onClose }: { lib: Library; p: Project; plan?: ProjectPlan; pattern: PatternSummary | undefined; onClose: () => void }) {
  return <Celebration p={p} plan={plan} picture={useProjectPicture(lib, p, pattern)} onClose={onClose} />;
}

type SectionProps = ItemProps & { lib: Library; p: Project; plan: ProjectPlan | undefined; pattern: PatternSummary | undefined; patterns: PatternSummary[] | null; canEdit: boolean; onNotice: (t: string) => void };

/** What both looks are given: its picture, what is said of it, ⋯ with the moves in the queue (dragging does the same). */
function useItem({ lib, p, plan, pattern, patterns, canEdit, onNotice, queued, first, last, onNudge, ...item }: SectionProps) {
  return {
    ...item, p, pic: useProjectPicture(lib, p, pattern), facts: useProjectFacts(p, plan),
    menu: <ProjectMenuSection project={p} canEdit={canEdit} onNotice={onNotice} lib={lib} patterns={patterns} withFocus move={queued && !(first && last) ? { first, last, by: onNudge } : undefined} />,
  };
}

// a place in the queue is said where the queue is what's shown; its room is there in every order, so no picture moves
const ProjectLineSection = (props: SectionProps) => <ProjectLineView {...useItem(props)} place={props.by === "status" ? (props.plan?.place ?? null) : null} />;
const ProjectCardSection = (props: SectionProps) => <ProjectCardView {...useItem(props)} />;
