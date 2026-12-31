"use client";

import { Button, Notice } from "../../kit";
import { choice, definePlay, flag, text, width } from "./play";

export const NoticePlay = definePlay({
  height: 160,
  knobs: {
    text: text("Ви не увійшли: дизайни лишаються тільки в цьому браузері."),
    action: flag(true),
    size: choice<"sm" | "md">({ sm: 1, md: 1 }, "md"),
    alert: flag(),
    width: width(520),
  },
  draw: ({ text, action, ...v }) => <Notice {...v} action={action ? <Button size="sm">Увійти</Button> : undefined}>{text}</Notice>,
});
