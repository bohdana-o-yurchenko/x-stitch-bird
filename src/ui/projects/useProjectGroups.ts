"use client";

import { useState, type DragEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { ProjectPlan } from "@/core/projects/plan";
import { QUEUE_ORDER, type Project, type Status } from "@/core/projects/projects";
import type { StashItem } from "@/core/stash/stash";
import { changeStatus, moveProject, nudge } from "@/editor/queue";
import { useChange, useFlash } from "./changes";
import { readiness, type GroupBy } from "@/core/projects/queueGroups";
import { useClosedGroups } from "../hooks/useClosedGroups";
import { useFinish } from "./useFinish";

const CLOSED_AT_FIRST = ["done"];

type ProjectGroup = { key: string; title: string; meta?: ReactNode; status?: Status; items: Project[] };

/**
 * Every project in groups, without its layout (SPEC §15.73, §15.77): by status in the queue's order — a project is
 * dragged (or moved with ↑ ↓) within its group, or dropped on another status (said with Undo; onto Finished: the Finish
 * finished at once, then the congratulations); by manufacturer; by readiness (B55). Nothing moves in the last two.
 */
export function useProjectGroups({ list, plans, stash, by, canEdit }: { list: Project[]; plans: ReadonlyMap<string, ProjectPlan>; stash: readonly StashItem[]; by: GroupBy; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const flash = useFlash();
  const [dragging, setDragging] = useState<Project | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [target, setTarget] = useState<Status | null>(null);
  const closed = useClosedGroups("projects", CLOSED_AT_FIRST);
  /** Just finished: the congratulations, with its plan as it was (what came from the kit). */
  const [celebrating, setCelebrating] = useState<{ id: string; plan?: ProjectPlan } | null>(null);
  const finish = useFinish();

  const stop = () => {
    setDragging(null);
    setOver(null);
    setTarget(null);
  };
  const moveTo = (p: Project, st: Status) => {
    stop();
    if (st === p.status) return;
    if (st === "done") {
      const plan = plans.get(p.id);
      return void finish(p, plan, stash).then((ok) => ok && setCelebrating({ id: p.id, plan }));
    }
    void run(() => changeStatus(p.id, st), () => t("movedTo", { name: p.name, status: t(`status_${st}`) }), { smooth: true });
  };
  const dropBefore = (before: string | null) => {
    const p = dragging;
    stop();
    if (p && p.id !== before) void run(() => moveProject(p.id, before), undefined, { smooth: true });
  };
  // drag events: over an item of its own group (its place), or over another group / a status chip (a new status)
  const overItem = (q: Project) => (e: DragEvent) => {
    if (!dragging || dragging.status !== q.status) return;
    e.preventDefault();
    e.stopPropagation();
    if (over !== q.id) setOver(q.id);
    if (target) setTarget(null);
  };
  const overStatus = (st: Status) => (e: DragEvent) => {
    if (!dragging) return;
    e.preventDefault();
    e.stopPropagation();
    if (st === dragging.status) {
      if (target) setTarget(null);
      return;
    }
    if (target !== st) setTarget(st);
    if (over) setOver(null);
  };

  const groups: ProjectGroup[] = by === "status"
    ? QUEUE_ORDER.map((st) => ({ key: st, title: t(`status_${st}`), meta: t(`groupHint_${st}`), status: st, items: list.filter((p) => p.status === st) }))
    : by === "readiness" ? readiness(list, plans).map((g) => ({ ...g, title: t(`ready_${g.key}`), meta: t(`readyHint_${g.key}`) }))
    : [...new Set(list.map((p) => p.maker?.trim() ?? ""))].sort((a, b) => (!a ? 1 : !b ? -1 : a.localeCompare(b))).map((m) => ({ key: `m:${m}`, title: m || t("noMaker"), items: list.filter((p) => (p.maker?.trim() ?? "") === m) }));

  return {
    groups, dragging, over, target, celebrating,
    /** The finished ones, folded until asked for; as left the last time. */
    showDone: !closed.isClosed("done"), setShowDone: (show: boolean) => closed.setClosed("done", !show),
     closeCelebration: () => setCelebrating(null),
    /** Dragging over the queue, away from a status: no target. */
    queueDragOver: () => target && setTarget(null),
    /** A status chip of the bar: where a dragged project can go. */
    rail: (st: Status) => {
      const own = dragging?.status === st;
      return {
        own, target: target === st,
        onDragOver: dragging ? overStatus(st) : undefined,
        onDrop: dragging ? (e: DragEvent) => {
          e.preventDefault();
          if (own) stop();
          else moveTo(dragging, st);
        } : undefined,
      };
    },
    /** A group as a place a dragged project can go. */
    groupDrag: (g: ProjectGroup) => {
      const own = !!dragging && g.status === dragging.status;
      return {
        other: !!dragging && !!g.status && !own,
        target: target === g.status,
        movable: canEdit && by === "status" && g.status !== "done",
        onDragOver: g.status && dragging ? overStatus(g.status) : undefined,
        onDrop: g.status && dragging ? (e: DragEvent) => {
          e.preventDefault();
          if (own) dropBefore(over);
          else moveTo(dragging, g.status!);
        } : undefined,
      };
    },
    /** What an item of the list needs: whether it flashes, what's dragged over it, and how it's dragged and nudged. */
    itemProps: (p: Project, i: number, items: Project[], movable: boolean) => ({
      withStatus: by !== "status", flash: flash.has(p.id), over: over === p.id, movable,
      first: i === 0, last: i === items.length - 1,
      onNudge: (d: -1 | 1) => void run(() => nudge(p.id, d), undefined, { smooth: true }),
      drag: movable ? {
        draggable: true,
        onDragStart: (e: DragEvent) => {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", p.id);
          // the browser takes the picture of what's dragged first; the page changes a moment later
          setTimeout(() => setDragging(p), 0);
        },
        onDragEnd: stop,
        onDragOver: overItem(p),
        onDrop: (e: DragEvent) => {
          // onto a row of another status: that's the group's drop (a new status), not a place among these
          if (!dragging || dragging.status !== p.status) return;
          e.preventDefault();
          e.stopPropagation();
          dropBefore(p.id);
        },
      } : {},
    }),
  };
}
