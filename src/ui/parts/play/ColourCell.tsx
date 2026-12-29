"use client";

import { ColourCell } from "../../common/ColourCell";
import { NoteSign } from "../../common/NoteSign";
import { choice, definePlay, flag, text, width } from "./play";

export const ColourCellPlay = definePlay({
  knobs: {
    hex: text("#C72B3B"),
    label: text("DMC 321"),
    name: text("Red"),
    note: text(),
    round: flag(),
    size: choice<"md" | "lg">({ md: 1, lg: 1 }, "md"),
    copies: flag(),
    mark: flag(),
    width: width(250),
  },
  draw: ({ name, note, copies, mark, label, ...v }) => <ColourCell {...v} label={label} name={name || undefined} note={note || undefined} copy={copies ? label : undefined} mark={mark ? <NoteSign text="коробка 2" /> : undefined} />,
});
