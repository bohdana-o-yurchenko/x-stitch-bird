"use client";

import { useState } from "react";
import type { Family } from "@/core/catalog/colourInfo";
import { HuePicker } from "../../common/HuePicker";
import { Posed, SampleBoard } from "../StateBoard";
import type { Pose } from "../poses";

const none = () => {};
function Live({ start = null, size }: { start?: Family | null; size?: "lg" }) {
  const [f, setF] = useState<Family | null>(start);
  return <HuePicker size={size} value={f} onPick={setF} />;
}
const posed = (as: Pose[], value: Family | null, at: Family) => <Posed as={as} on={`[data-family=${at}]`}><HuePicker value={value} onPick={none} /></Posed>;

export function HuePickerExample() {
  return (
    <SampleBoard items={[
      { name: "Rest", width: 340, draw: <div data-testid="live-hue"><Live /></div> },
      { name: "Hover", width: 340, draw: posed(["hover"], null, "teal") },
      { name: "Focus", width: 340, draw: posed(["focus"], null, "red") },
      { name: "Pressed", width: 340, draw: posed(["hover", "press"], null, "red") },
      { name: "One chosen: a ring and a tick", width: 340, draw: <HuePicker value="blue" onPick={none} /> },
      { name: "Chosen, pointed at: ✕, a press clears", width: 340, draw: posed(["hover"], "blue", "blue") },
      { name: "Chosen, focus", width: 340, draw: posed(["focus"], "blue", "blue") },
      { name: "A light one chosen", width: 340, draw: <HuePicker value="neutral" onPick={none} /> },
      { name: "Loading", width: 340, draw: <div data-testid="live-off"><HuePicker value={null} onPick={none} disabled /></div> },
      { name: "Loading, one chosen", width: 340, draw: <HuePicker value="yellow" onPick={none} disabled /> },
      { name: "Phone, in Filters: 44, two rows", width: 340, draw: <div data-testid="live-hue-lg"><Live size="lg" start="green" /></div> },
    ]} />
  );
}
