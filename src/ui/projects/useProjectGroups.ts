"use client";

import { useEffect, useState, type DragEvent } from "react";
import { useTranslations } from "next-intl";
import type { ProjectPlan } from "@/core/projects/plan";
import { QUEUE_ORDER, type Project, type Status } from "@/core/projects/projects";
import type { StashItem } from "@/core/stash/stash";
import { changeStatus, moveProject, nudge } from "@/editor/queue";
import type { IconName } from "../kit";
import { useChange, useFlash } from "./changes";
import { readiness, type GroupBy } from "@/core/projects/queueGroups";
import { useClosedGroups } from "../hooks/useClosedGroups";
import { useEdgeScroll } from "../hooks/useEdgeScroll";
import { useFinish } from "./useFinish";

const CLOSED_AT_FIRST = ["done"];
/** What a group of the readiness order is marked with. */
const READY_ICON: Record<string, IconName> = { all: "check", missing: "alert", unknown: "search" };

type ProjectGroup = { key: string; title: string; status?: Status; icon?: IconName; items: Project[] };

/**
 * Every project in groups, without its layout (SPEC §15.73, §15.77): by status in the queue's order; by manufacturer; by
 * readiness (B55). `names`: the seven statuses at the left, with how many of `all` each has. A project is dragged onto one of
 * them in any order; by status also onto the rows of its group, or between those of its own (its place in the queue, moved in
 * its ⋯ too). Said with Undo; onto Finished: it is finished at once, then the congratulations.
 * Every group folds by its heading and is left that way (L5); while `searching`, all are open. `tiles`: they stand in a row, not
 * one under another.
 */
export function useProjectGroups({ all, list, plans, stash, by, tiles, canEdit, searching }: { all: readonly Project[]; list: Project[]; plans: ReadonlyMap<string, ProjectPlan>; stash: readonly StashItem[]; by: GroupBy; tiles: boolean; canEdit: boolean; searching: boolean }) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const flash = useFlash();
  const [dragging, setDragging] = useState<Project | null>(null);
  /** The row it would stand before, or (the last one) after. */
  const [over, setOver] = useState<{ id: string; after: boolean } | null>(null);
  const [target, setTarget] = useState<Status | null>(null);
  const closed = useClosedGroups("projects", CLOSED_AT_FIRST);
  // folded while searching: for this search only, what is remembered stays
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  if (!searching && folded.size) setFolded(new Set());
  /** Just finished: the congratulations, with its plan as it was (what came from the kit). */
  const [celebrating, setCelebrating] = useState<{ id: string; plan?: ProjectPlan } | null>(null);
  const finish = useFinish();
  const byStatus = by === "status";

  useEdgeScroll(!!dragging);
  // away from everything that takes it: nowhere to go
  useEffect(() => {
    if (!dragging) return;
    const away = () => {
      setTarget(null);
      setOver(null);
    };
    // the window: React's own listeners are on the document
    window.addEventListener("dragover", away);
    return () => window.removeEventListener("dragover", away);
  }, [dragging]);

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
    void run(() => changeStatus(p.id, st), () => t("movedTo", { name: p.name, status: t(`status_${st}`) }));
  };
  /** To its new place among its own; where it stands already: nothing. */
  const settle = () => {
    const p = dragging, at = over;
    stop();
    if (p && at) void run(() => moveProject(p.id, at.after ? null : at.id));
  };
  // over a row of its own group: its place, above the row or under it
  const overItem = (i: number, items: Project[]) => (e: DragEvent<HTMLElement>) => {
    const q = items[i]!;
    if (!dragging || dragging.status !== q.status) return;
    e.preventDefault();
    e.stopPropagation();
    const b = e.currentTarget.getBoundingClientRect(), under = tiles ? e.clientX > b.left + b.width / 2 : e.clientY > b.top + b.height / 2;
    const to = under ? i + 1 : i, from = items.findIndex((x) => x.id === dragging.id);
    const next = to === from || to === from + 1 ? null : to < items.length ? { id: items[to]!.id, after: false } : { id: q.id, after: true };
    if (next?.id !== over?.id || next?.after !== over?.after) setOver(next);
    if (target) setTarget(null);
  };
  // over a status, its name or its rows: a new status
  const overStatus = (st: Status) => (e: DragEvent) => {
    const own = st === dragging?.status;
    // its own: only between its rows
    if (!dragging || (own && !over)) return;
    e.preventDefault();
    e.stopPropagation();
    if (target !== (own ? null : st)) setTarget(own ? null : st);
    if (!own && over) setOver(null);
  };
  /** A status as a place a dragged project can go. */
  const drop = (st: Status | undefined) => (st && dragging ? {
    onDragOver: overStatus(st),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      if (st === dragging.status) settle();
      else moveTo(dragging, st);
    },
  } : undefined);

  const groups: ProjectGroup[] = (byStatus ? QUEUE_ORDER.map((st) => ({ key: st, title: t(`status_${st}`), status: st, items: list.filter((p) => p.status === st) }))
    : by === "readiness" ? readiness(list, plans).map((g) => ({ ...g, title: t(`ready_${g.key}`), icon: READY_ICON[g.key] }))
    : [...new Set(list.map((p) => p.maker?.trim() ?? ""))].sort((a, b) => (!a ? 1 : !b ? -1 : a.localeCompare(b))).map((m) => ({ key: `m:${m}`, title: m || t("noMaker"), items: list.filter((p) => (p.maker?.trim() ?? "") === m) })))
    // a status with no projects has only its name at the left
    .filter((g) => g.items.length);
  const setOpen = (key: string, open: boolean) => {
    if (!searching) return closed.setClosed(key, !open);
    const next = new Set(folded);
    if (open) next.delete(key);
    else next.add(key);
    setFolded(next);
  };

  return {
    groups, dragging, celebrating, setOpen,
    names: QUEUE_ORDER.map((st) => ({
      key: st, title: t(`status_${st}`), hint: t(`groupHint_${st}`), count: all.filter((p) => p.status === st).length,
      over: target === st, own: dragging?.status === st, drop: dragging?.status === st ? undefined : drop(st),
    })),
    open: (key: string) => (searching ? !folded.has(key) : !closed.isClosed(key)),
    closeCelebration: () => setCelebrating(null),
    /** Its rows pale while something is dragged, unless it would go there. */
    pale: (g: ProjectGroup) => !!dragging && !(byStatus && (g.status === dragging.status || g.status === target)),
    groupDrop: (g: ProjectGroup) => (byStatus ? drop(g.status) : undefined),
    /** What an item of the list needs: whether it flashes, what's dragged over it, and how it's dragged and nudged. */
    itemProps: (p: Project, i: number, items: Project[]) => ({
      by, flash: flash.has(p.id), over: over?.id === p.id ? (over.after ? "after" as const : "before" as const) : undefined, inHand: dragging?.id === p.id,
      queued: canEdit && byStatus && p.status !== "done",
      first: i === 0, last: i === items.length - 1,
      onNudge: (d: -1 | 1) => void run(() => nudge(p.id, d)),
      drag: canEdit && p.status !== "done" ? {
        draggable: true,
        onDragStart: (e: DragEvent) => {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", p.id);
          // the browser takes the picture of what's dragged first; the page changes a moment later
          setTimeout(() => setDragging(p), 0);
        },
        onDragEnd: stop,
        onDragOver: byStatus ? overItem(i, items) : undefined,
      } : {},
    }),
  };
}
