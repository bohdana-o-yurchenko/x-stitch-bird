"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { QUEUE_ORDER, type Project } from "@/core/projects/projects";
import { cx } from "../common/widgets";
import { frame } from "../common/pageFrame";
import s from "./projects.module.css";
import { Button, Card } from "../kit";
import type { View, GroupBy } from "@/core/projects/queueGroups";
import type { useProjectGroups } from "./useProjectGroups";

/**
 * Every project in groups (SPEC §15.73, §15.77), as cards or rows. By status — in the queue's order (stitching,
 * paused, planned, gathered; wished-for; finished folded) — a project is dragged (or moved with ↑ ↓) within its
 * group. Above them a bar of every status, with its count, stays in view while scrolling (a click goes to the group);
 * dragging, its chips and the other groups are where a project can go — dropped there, it takes that status at the
 * end of its group, said with Undo (onto Finished: the Finish dialog). By manufacturer: the same order, nothing moves.
 * By readiness (B55): the ones with everything first, then those missing the fewest, then those whose materials
 * aren't known yet; finished last, folded. Nothing moves there either.
 * What is dragged and dropped comes in `q` (useProjectGroups); `item` draws one project; `dialogs` the Finish dialog.
 */
export function ProjectGroupsView({ q, list, view, by, item, dialogs }: {
  q: ReturnType<typeof useProjectGroups>;
  list: Project[];
  view: View;
  by: GroupBy;
  item: (p: Project, i: number, items: Project[], movable: boolean) => ReactNode;
  dialogs: ReactNode;
}) {
  const t = useTranslations("projectsPage");
  return (
    <div className={s.queue} data-testid="queue" onDragOver={q.queueDragOver}>
      {by === "status" && (
        // every status, always in view while scrolling: where each group is (a click goes there), and — dragging —
        // where a project can go
        <nav className={cx(s.rail, q.dragging && s.railDragging)} aria-label={t("status")} data-testid="status-rail">
          {QUEUE_ORDER.map((st) => {
            const n = list.filter((p) => p.status === st).length, r = q.rail(st);
            return (
              <button key={st} type="button" className={cx(s.railChip, r.own && s.railOwn, r.target && s.railTarget)} disabled={!n && !q.dragging}
                onClick={() => document.querySelector(`[data-testid="group-${st}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                onDragOver={r.onDragOver}
                onDrop={r.onDrop} data-testid={`rail-${st}`}>
                {t(`status_${st}`)}<span className={s.railN}>{n}</span>
              </button>
            );
          })}
        </nav>
      )}
      {q.groups.map((g) => {
        // an empty status isn't shown, not even while dragging (the page doesn’t move): its chip in the bar is where it’s dropped
        if (!g.items.length) return null;
        const d = q.groupDrag(g);
        const done = g.status === "done", open = !done || q.showDone;
        return (
          <div key={g.key} className={cx(s.group, d.other && s.groupOther, d.other && d.target && s.groupTarget)} data-testid={`group-${g.key}`}
            onDragOver={d.onDragOver}
            onDrop={d.onDrop}>
            <Card title={g.title} meta={done ? String(g.items.length) : g.meta} flush={view === "list" && open && g.items.length > 0}
              actions={done ? <Button size="sm" aria-expanded={q.showDone} onClick={() => q.setShowDone(!q.showDone)}>{q.showDone ? t("hideDone") : t("showDone")}</Button> : null}>
              {!open ? null : view === "list" ? g.items.map((p, i) => item(p, i, g.items, d.movable))
                : <div className={cx(frame.grid, s.groupGrid)}>{g.items.map((p, i) => item(p, i, g.items, d.movable))}</div>}
            </Card>
            {g.status && <span className={s.groupDrop} aria-hidden>→ {t(`status_${g.status}`)}</span>}
          </div>
        );
      })}

      {dialogs}
    </div>
  );
}
