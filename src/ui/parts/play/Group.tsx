"use client";

import { Group } from "../../common/Group";
import { SourcePick } from "../../common/SourcePick";
import { STATUSES, type Status } from "@/core/projects/projects";
import { choice, definePlay, flag, number, optionalIcon, some, text, width } from "./play";

export const GroupPlay = definePlay({
  height: 200,
  knobs: {
    title: text("Вишиваю"),
    count: number(1, { max: 99 }),
    status: choice<Status | "none">({ none: 1, ...(Object.fromEntries(STATUSES.map((x) => [x, 1])) as Record<Status, 1>) }, "active"),
    icon: optionalIcon(),
    info: text(),
    shut: text("6 кольорів, бракує 2"),
    hint: text("першими отримують матеріали"),
    tools: flag(),
    list: flag(),
    beside: flag(),
    over: flag(),
    open: flag(true),
    rows: text("Зимова сова"),
    width: width(560),
  },
  draw: ({ title, count, status, icon, info, shut, hint, tools, rows, ...v }, set) => (
    <Group {...v} title={title} count={count || undefined} status={some(status)} icon={some(icon)} info={info || undefined} shut={shut || undefined} hint={hint || undefined}
      tools={tools ? <SourcePick what="муліне" value="stash" testId="pg-group-source" onChange={() => {}} /> : undefined} onToggle={(open) => set({ open })}>
      <p style={{ margin: 0, padding: "12px 0" }}>{rows}</p>
    </Group>
  ),
});
