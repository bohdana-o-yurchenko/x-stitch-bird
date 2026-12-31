"use client";

import { Button, Card } from "../../kit";
import { choice, definePlay, flag, optionalIcon, some, text, width } from "./play";

export const CardPlay = definePlay({
  height: 220,
  knobs: {
    title: text("Проєкти"),
    meta: text("2"),
    body: text("Почато на новій канві, відшито лівий верхній кут."),
    icon: optionalIcon(),
    actions: flag(true),
    block: flag(),
    section: flag(),
    flush: flag(),
    tone: choice<"none" | "danger">({ none: 1, danger: 1 }, "none"),
    width: width(380),
  },
  draw: ({ title, meta, body, icon, actions, tone, ...v }) => (
    <Card {...v} title={title || undefined} meta={meta || undefined} icon={some(icon)} tone={some(tone)} actions={actions ? <Button size="sm">Змінити</Button> : undefined}><p style={{ margin: 0 }}>{body}</p></Card>
  ),
});
