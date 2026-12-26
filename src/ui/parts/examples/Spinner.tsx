"use client";

import { Spinner, Waiting } from "../../kit";
import { SampleBoard } from "../StateBoard";

export function SpinnerExample() {
  return (
    <SampleBoard items={[
      { name: "In a button", draw: <Spinner size="sm" /> },
      { name: "A long wait", draw: <Spinner label="Завантаження…" /> },
      { name: "A place kept: empty for a second", width: 240, draw: <Waiting height={160} label="Завантаження…" testId="kept-place" /> },
    ]} />
  );
}
