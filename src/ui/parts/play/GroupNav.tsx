"use client";

import { QUEUE_ORDER, type Status } from "@/core/projects/projects";
import { SidePanel } from "../../common/SidePanel";
import { GroupNav } from "../../kit";
import { STATUS_NAMES } from "../examples/GroupNav";
import { choice, definePlay, flag, number, some } from "./play";

const statuses = (init: Status | "none") => choice<Status | "none">({ none: 1, ...(Object.fromEntries(QUEUE_ORDER.map((x) => [x, 1])) as Record<Status, 1>) }, init);

export const GroupNavPlay = definePlay({
  height: 620,
  contain: true,
  knobs: { current: statuses("active"), dragging: flag(), over: statuses("none"), own: statuses("none"), signs: flag(true), hints: flag(true), counts: flag(true), height: number(580, { min: 200, max: 580, step: 20 }) },
  draw: ({ current, dragging, over, own, signs, hints, counts, height }, set) => (
    <div style={{ height, display: "flex" }}>
      <SidePanel label="Статуси" size="slim" strip>
        <GroupNav label="Статуси" current={some(current) ?? null} dragging={dragging} onPick={(key) => set({ current: key as Status })}
          names={STATUS_NAMES.map((n) => ({ ...n, sign: signs ? n.sign : undefined, hint: hints ? n.hint : undefined, count: counts ? n.count : undefined, over: n.key === over, own: n.key === own }))} />
      </SidePanel>
    </div>
  ),
});
