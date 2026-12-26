"use client";

import { Spinner } from "../../kit";
import { SampleBoard } from "../StateBoard";

export function SpinnerExample() {
  return (
    <SampleBoard items={[
      { name: "In a button", draw: <Spinner size="sm" /> },
      { name: "A long wait", draw: <Spinner label="Завантаження…" /> },
    ]} />
  );
}
