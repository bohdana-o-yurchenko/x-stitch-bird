"use client";

import { Disclosure } from "../../kit";
import { choice, definePlay, flag, optionalIcon, some, text, width } from "./play";

export const DisclosurePlay = definePlay({
  height: 160,
  knobs: {
    label: text("Додатково"),
    body: text("Те, що потрібно не щоразу."),
    note: text(),
    icon: optionalIcon(),
    look: choice<"plain" | "bold" | "big">({ plain: 1, bold: 1, big: 1 }, "plain"),
    size: choice<"md" | "lg">({ md: 1, lg: 1 }, "md"),
    open: flag(),
    width: width(380),
  },
  draw: ({ label, body, note, icon, ...v }, set) => (
    <Disclosure {...v} label={label} note={note || undefined} icon={some(icon)} onToggle={(open) => set({ open })}><p style={{ margin: 0 }}>{body}</p></Disclosure>
  ),
});
