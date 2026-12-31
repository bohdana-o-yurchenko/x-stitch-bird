"use client";

import { useState } from "react";
import { SourceChip } from "../../kit";
import { StateBoard } from "../StateBoard";

const FROM = ["зі скрині", "з набору", "купити"];

function Chip({ start, lg, off }: { start: number; lg?: boolean; off?: boolean }) {
  const [at, setAt] = useState(start);
  return <SourceChip size={lg ? "lg" : "sm"} title="Звідки" label={FROM[at]!} items={off ? [] : FROM.map((label, n) => ({ label, checked: n === at, onClick: () => setAt(n) }))} />;
}

const row = (name: string, start: number, lg?: boolean) => ({ name, draw: (state: string) => <Chip start={start} lg={lg} off={state === "Disabled"} /> });

export function SourceChipExample() {
  return <StateBoard states={["Normal", "Hover", "Focus", "Pressed", "Disabled"]} rows={[row("Laptop", 0), row("Kit", 1), row("To buy", 2), row("Touch", 0, true)]} />;
}
