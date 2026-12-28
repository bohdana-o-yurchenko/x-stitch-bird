"use client";

import { PlanCard } from "../../account/PlanCard";
import { SampleBoard } from "../StateBoard";

export function PlanCardExample() {
  return (
    <SampleBoard items={[
      { name: "Yours", width: 400, draw: <PlanCard plan="free" yours /> },
      { name: "The other one", width: 400, draw: <PlanCard plan="pro" /> },
      { name: "Not yet", width: 400, draw: <PlanCard plan="pro" soon /> },
    ]} />
  );
}
