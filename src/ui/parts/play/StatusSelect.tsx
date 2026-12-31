"use client";

import { STATUSES, type Status } from "@/core/projects/projects";
import { StatusSelect } from "../../common/StatusSelect";
import { IconButton } from "../../kit";
import { choice, definePlay, flag, number, width } from "./play";

export const StatusSelectPlay = definePlay({
  knobs: {
    value: choice<Status>(Object.fromEntries(STATUSES.map((x) => [x, 1])) as Record<Status, 1>, "active"),
    ground: flag(true),
    say: flag(true),
    place: number(1, { max: 99 }),
    readOnly: flag(),
    disabled: flag(),
    buttons: flag(true),
    width: width(328),
  },
  draw: ({ place, readOnly, buttons, ...v }, set) => (
    <StatusSelect {...v} place={place || null} onChange={readOnly ? undefined : (value) => set({ value })}>{buttons ? <IconButton icon="star" variant="accent" label="У фокусі" pressed /> : undefined}</StatusSelect>
  ),
});
