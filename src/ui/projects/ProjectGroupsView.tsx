"use client";

import type { ReactNode, Ref } from "react";
import type { Project } from "@/core/projects/projects";
import { Group } from "../common/Group";
import { Tiles } from "../common/Tiles";
import { cx } from "../common/widgets";
import { Moving } from "../kit";
import s from "./list.module.css";
import type { GroupBy, View } from "@/core/projects/queueGroups";
import type { useProjectGroups } from "./useProjectGroups";

/**
 * Every project in groups (SPEC §15.73, §15.77), as cards or rows, each folding by its heading. By status — in the
 * queue's order (stitching, paused, planned, gathered, kitting, wished-for, finished) — a project is dragged (or moved
 * in its ⋯) within its group, or dropped on another status' name or rows, taking that status at the end of its group,
 * said with Undo (onto Finished: it is finished). While something is dragged the names out of view come to the window's
 * edge, the empty statuses' too. By manufacturer and by readiness nothing moves.
 * What is dragged and dropped comes in `q` (useProjectGroups); `item` draws one project; `dialogs` the Finish dialog.
 */
export function ProjectGroupsView({ q, listRef, view, by, item, dialogs }: {
  q: ReturnType<typeof useProjectGroups>;
  /** While something is dragged, the names are moved (useDragNames). */
  listRef: Ref<HTMLDivElement>;
  view: View;
  by: GroupBy;
  item: (p: Project, i: number, items: Project[], movable: boolean) => ReactNode;
  dialogs: ReactNode;
}) {
  return (
    <div ref={listRef} className={cx(s.queue, q.dragging && s.dragging)} data-testid="queue" onDragOver={q.queueDragOver}>
      {/* another way to look at them (a search, a grouping, tiles) is simply there; a project that goes to another place travels */}
      <Moving by={q.groups.map((g) => `${g.key}: ${g.items.map((p) => p.id).join()}`).join("\n")} view={`${view} ${by}`}>
      {q.groups.map((g) => {
        const d = q.groupDrag(g), empty = !g.items.length;
        return (
          <div key={g.key} className={cx(s.group, empty && s.empty, (d.own || d.target) && s.kept)} data-group data-empty={empty || undefined} data-testid={`group-${g.key}`}
            onDragOver={d.onDragOver}
            onDrop={d.onDrop}>
            <Group beside over={d.target && !d.own} headClassName={s.name} title={g.title} count={g.items.length} status={g.status} icon={g.icon} hint={g.hint} open={q.open(g.key)} onToggle={(open) => q.setOpen(g.key, open)}>
              {!empty && (
                <div className={cx(s.rows, view === "gallery" && s.tiles)}>
                  {view === "list" ? g.items.map((p, i) => item(p, i, g.items, d.movable)) : <Tiles>{g.items.map((p, i) => item(p, i, g.items, d.movable))}</Tiles>}
                </div>
              )}
            </Group>
          </div>
        );
      })}
      </Moving>

      {dialogs}
    </div>
  );
}
