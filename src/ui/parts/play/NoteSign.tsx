"use client";

import { NoteSign } from "../../common/NoteSign";
import { definePlay, text } from "./play";

export const NoteSignPlay = definePlay({
  knobs: { text: text("у синій коробці на верхній полиці") },
  draw: (v) => <NoteSign {...v} />,
});
