"use client";

import { IconButton, type ButtonSize, type IconButtonVariant } from "../../kit";
import { choice, definePlay, flag, icon, text } from "./play";

export const IconButtonPlay = definePlay({
  knobs: {
    icon: icon("dots"),
    label: text("Ще"),
    variant: choice<IconButtonVariant>({ plain: 1, quiet: 1, accent: 1, danger: 1, filled: 1, soft: 1 }, "plain"),
    size: choice<ButtonSize>({ sm: 1, md: 1, lg: 1 }, "md"),
    pressed: choice<"none" | "true" | "false">({ none: 1, true: 1, false: 1 }, "none"),
    busy: flag(),
    turning: flag(),
    disabled: flag(),
  },
  draw: ({ pressed, ...v }) => <IconButton {...v} pressed={pressed === "none" ? undefined : pressed === "true"} />,
});
