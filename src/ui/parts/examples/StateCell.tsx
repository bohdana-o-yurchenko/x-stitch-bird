"use client";

import { StateCell } from "../../common/StateCell";
import { SampleBoard } from "../StateBoard";

export function StateCellExample() {
  return (
    <SampleBoard items={[
      { name: "In the stash", width: 190, draw: <StateCell kind="ok">є в запасі</StateCell> },
      { name: "On its way", width: 190, draw: <StateCell kind="way">1 моток в дорозі</StateCell> },
      { name: "Missing", width: 190, draw: <StateCell kind="miss">бракує 12 м</StateCell> },
      { name: "On the list", width: 190, draw: <StateCell kind="listed">у списку</StateCell> },
      { name: "Not needed", width: 190, draw: <StateCell kind="free">не потрібно</StateCell> },
      { name: "Long: it wraps past its sign", width: 150, draw: <StateCell kind="miss">бракує відрізу 30 × 40 см</StateCell> },
    ]} />
  );
}
