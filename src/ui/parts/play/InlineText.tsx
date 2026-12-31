"use client";

import { InlineText } from "../../common/InlineText";
import { definePlay, flag, number, text, width } from "./play";

export const InlineTextPlay = definePlay({
  knobs: {
    value: text("Лелеки над озером"),
    label: text("Назва"),
    after: text(),
    placeholder: text("+ назва"),
    canEdit: flag(true),
    required: flag(),
    numeric: flag(),
    max: number(0, { max: 200 }),
    choices: flag(),
    width: width(280),
  },
  draw: ({ after, max, choices, ...v }, set) => (
    <InlineText {...v} after={after || undefined} max={max || undefined} choices={choices ? { list: ["VDV", "Dimensions", "Чарівна Мить"], what: "maker" } : undefined} onSave={async (value) => set({ value })} />
  ),
});
