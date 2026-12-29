"use client";

import { STATUSES, type Status } from "@/core/projects/projects";
import { StatusSign } from "../../common/StatusSign";
import type { IconSize } from "../../kit";
import { choice, definePlay } from "./play";

export const StatusSignPlay = definePlay({
  knobs: {
    status: choice<Status>(Object.fromEntries(STATUSES.map((x) => [x, 1])) as Record<Status, 1>, "active"),
    size: choice<IconSize>({ sm: 1, md: 1, lg: 1 }, "md"),
  },
  draw: (v) => <StatusSign {...v} />,
});
