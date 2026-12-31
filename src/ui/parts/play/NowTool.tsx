"use client";

import type { PaletteSlot } from "@/core/pattern/palette";
import { defaultCanvasTheme } from "@/render/theme";
import { KeyIconView } from "../../common/KeyIcon";
import { CurrentToolView } from "../../side/CurrentToolView";
import { definePlay, flag, icon, text, width } from "./play";

const slot: PaletteSlot = { hex: "#466A8E", ink: "#fff", sym: "sym:circle", t: "thread", st: "full", n: 2 };

export const NowToolPlay = definePlay({
  height: 220,
  knobs: {
    icon: icon("pencil"),
    name: text("Малювання"),
    shortcut: text("P"),
    note: text("пензель 1×1"),
    title: text("DMC 798"),
    strands: text("2 нитки"),
    type: text("хрестик"),
    colour: text("Delft Blue Dark"),
    hold: flag(),
    usesEntry: flag(true),
    entry: flag(true),
    editable: flag(true),
    width: width(336),
  },
  draw: ({ icon, name, shortcut, note, title, strands, type, colour, hold, usesEntry, entry, editable }) => (
    <CurrentToolView icon={icon as Parameters<typeof CurrentToolView>[0]["icon"]} name={name} shortcut={shortcut || null} hold={hold} notes={note ? [note] : []} usesEntry={usesEntry}
      slot={(entry ? slot : null) as PaletteSlot} entry={entry ? { title, strands, type, name: colour } : null} edit={editable ? () => {} : null}
      sign={(size) => <KeyIconView slot={slot} size={size} view="both" theme={defaultCanvasTheme} fabric="#F7F4EC" />} />
  ),
});
