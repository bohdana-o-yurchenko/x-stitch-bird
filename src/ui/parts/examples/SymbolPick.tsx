"use client";

import { useState } from "react";
import { SymbolPicker } from "../../dialogs/key-entry/SymbolPicker";
import { InEditor } from "../InEditor";
import { SampleBoard } from "../StateBoard";

const SHAPES = ["circle", "square", "triangle", "diamond", "star", "heart", "hexagon", "triangle-down", "circle-o", "square-o"].map((x) => `sym:${x}`);
const LINES = ["line:solid", "line:dashed", "line:dotted", "line:longdash", "line:dashdot"];

function Sample({ first, symbols, used }: { first: string; symbols: string[]; used: string[] }) {
  const [value, setValue] = useState(first);
  return <SymbolPicker value={value} used={new Set(used)} symbols={symbols} onPick={setValue} />;
}

/** The symbol of a key entry: a short row, "All…", the pencil; line styles for a line. */
export function SymbolPickExample() {
  return (
    <InEditor><SampleBoard items={[
      { name: "Symbols, one taken", width: 328, draw: <Sample first="sym:diamond" symbols={SHAPES} used={["sym:square"]} /> },
      { name: "Lines of a backstitch", width: 328, draw: <Sample first="line:solid" symbols={LINES} used={[]} /> },
    ]} /></InEditor>
  );
}
