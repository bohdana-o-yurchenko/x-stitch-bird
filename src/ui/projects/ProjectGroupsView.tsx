"use client";

import type { ReactNode } from "react";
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
 * in its ⋯) within its group, or dropped on another status' rows or its name at the left
 * (common/ListNav). Said with Undo (onto Finished: it is finished). Nothing in the list moves meanwhile, the others' rows pale.
 * What is dragged and dropped comes in `q` (useProjectGroups); `item` draws one project; `only`: one group is chosen at the left, the page has its name; `dialogs` the Finish dialog.
 */
export function ProjectGroupsView({ q, view, by, only, item, dialogs }: {
  q: ReturnType<typeof useProjectGroups>;
  view: View;
  by: GroupBy;
  only: boolean;
  item: (p: Project, i: number, items: Project[]) => ReactNode;
  dialogs: ReactNode;
}) {
  return (
    <div className={s.queue} data-testid="queue">
      {/* another way to look at them (a search, a grouping, tiles) is simply there; a project that goes to another place travels */}
      <Moving by={q.groups.map((g) => `${g.key}: ${g.items.map((p) => p.id).join()}`).join("\n")} view={`${view} ${by} ${only ? q.groups[0]?.key : ""}`}>
      {q.groups.map((g) => {
        const rows = view === "list" ? <div className={s.rows}>{g.items.map((p, i) => item(p, i, g.items))}</div>
          : <div className={s.tiles}><Tiles>{g.items.map((p, i) => item(p, i, g.items))}</Tiles></div>;
        return <div key={g.key} className={cx(s.group, q.pale(g) && s.pale)} data-group={g.key} data-testid={`group-${g.key}`} {...q.groupDrop(g)}>
          {only ? rows : <Group list testId={by === "maker" ? "fold-maker" : `fold-${g.key}`} title={g.title} count={g.items.length} status={g.status} icon={g.icon} open={q.open(g.key)} onToggle={(open) => q.setOpen(g.key, open)}>{rows}</Group>}
        </div>;
      })}
      </Moving>

      {dialogs}
    </div>
  );
}
