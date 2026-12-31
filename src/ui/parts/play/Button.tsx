"use client";

import { Button, type ButtonSize, type ButtonVariant } from "../../kit";
import { choice, definePlay, flag, optionalIcon, some, text } from "./play";

export const ButtonPlay = definePlay({
  knobs: {
    label: text("Зберегти"),
    variant: choice<ButtonVariant>({ soft: 1, primary: 1, danger: 1, dangerText: 1, good: 1, bad: 1, outline: 1, bare: 1, field: 1 }, "soft"),
    size: choice<ButtonSize>({ sm: 1, md: 1, lg: 1 }, "md"),
    icon: optionalIcon(),
    pressed: choice<"none" | "true" | "false">({ none: 1, true: 1, false: 1 }, "none"),
    caret: flag(),
    wide: flag(),
    tight: flag(),
    busy: flag(),
    disabled: flag(),
  },
  draw: ({ label, icon, pressed, ...v }) => <Button {...v} icon={some(icon)} pressed={pressed === "none" ? undefined : pressed === "true"}>{label}</Button>,
});
