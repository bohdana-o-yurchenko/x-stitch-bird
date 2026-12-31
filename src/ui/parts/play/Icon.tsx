"use client";

import { Icon, type IconSize } from "../../kit";
import { choice, definePlay, flag, icon } from "./play";

export const IconPlay = definePlay({
  knobs: { name: icon("spool"), size: choice<IconSize>({ sm: 1, md: 1, lg: 1 }, "md"), on: flag() },
  draw: (v) => <Icon {...v} />,
});
