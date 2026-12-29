"use client";

import { Tag, type TagTone } from "../../kit";
import { choice, definePlay, optionalIcon, some, text } from "./play";

export const TagPlay = definePlay({
  knobs: { label: text("у дорозі"), tone: choice<TagTone>({ default: 1, accent: 1, success: 1, danger: 1 }, "default"), icon: optionalIcon(), title: text() },
  draw: ({ label, tone, icon, title }) => <Tag tone={tone} icon={some(icon)} title={title || undefined}>{label}</Tag>,
});
