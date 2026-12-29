"use client";

import { STATUSES, type Status } from "@/core/projects/projects";
import { ProjectLine } from "../../common/ProjectLine";
import { choice, definePlay, flag, some, text, width } from "./play";

export const ProjectLinePlay = definePlay({
  knobs: {
    need: text("бракує 4"),
    status: choice<Status | "none">({ none: 1, ...(Object.fromEntries(STATUSES.map((x) => [x, 1])) as Record<Status, 1>) }, "none"),
    first: text("VDV"),
    second: text("≈ 1 день"),
    hint: text("За звичним темпом"),
    cut: flag(),
    width: width(300),
  },
  draw: ({ need, status, first, second, hint, cut }) => <ProjectLine need={need || null} status={some(status)} rest={[first, second && { text: second, title: hint || undefined }]} cut={cut} />,
});
