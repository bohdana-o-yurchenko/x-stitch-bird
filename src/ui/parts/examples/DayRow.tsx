"use client";

import { DayRow } from "../../projects/DayRow";
import { SampleBoard } from "../StateBoard";

const day = (stitches: number, total: number, done: number, minutes?: number, note?: string) =>
  ({ entry: { id: `d${total}`, project: "p", day: "2026-12-22", stitches, minutes, note }, stitches, total, done });
const none = () => {};

export function DayRowExample() {
  return (
    <SampleBoard items={[
      { name: "In the diary", width: 900, draw: <ul style={{ listStyle: "none", margin: 0, padding: 0 }}><DayRow d={day(400, 3100, 0.76, 45, "finished the wing")} total={4100} onEdit={none} onDelete={none} /></ul> },
      { name: "Among the last days, read-only", width: 900, draw: <ul style={{ listStyle: "none", margin: 0, padding: 0 }}><DayRow d={day(800, 3900, 0.95)} total={4100} short /></ul> },
    ]} />
  );
}
