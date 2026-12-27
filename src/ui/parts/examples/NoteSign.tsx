"use client";

import { NoteSign } from "../../common/NoteSign";
import { SampleBoard } from "../StateBoard";

export function NoteSignExample() {
  return <SampleBoard items={[{ name: "At rest; pointed at, the note", width: 260, draw: <NoteSign text="у синій коробці на верхній полиці" testId="live-note" /> }]} />;
}
