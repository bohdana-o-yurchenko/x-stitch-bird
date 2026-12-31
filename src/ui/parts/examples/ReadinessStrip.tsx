"use client";

import { useState } from "react";
import type { Readiness } from "@/core/projects/readiness";
import { ReadinessBar, ReadinessPick, ReadinessStrip } from "../../common/ReadinessStrip";
import { SampleBoard } from "../StateBoard";

const SOME = { ready: 9, coming: 1, short: 2, total: 12 }, ALL = { ready: 12, coming: 0, short: 0, total: 12 };
function Live({ r, draw = "strip" }: { r: Readiness; draw?: "strip" | "pick" }) {
  const [filter, setFilter] = useState<"all" | "buy">("all"), Part = draw === "strip" ? ReadinessStrip : ReadinessPick;
  return <Part r={r} filter={filter} onFilter={setFilter} />;
}

export function ReadinessStripExample() {
  return (
    <SampleBoard items={[
      { name: "The bar", width: 600, draw: <ReadinessBar r={SOME} /> },
      { name: "The switch, on the line of a page’s tabs", width: 300, draw: <Live r={SOME} draw="pick" /> },
      { name: "Everything is there", width: 600, draw: <ReadinessBar r={ALL} /> },
      { name: "Everything is there: nothing to buy", width: 300, draw: <Live r={ALL} draw="pick" /> },
      { name: "Both", width: 600, draw: <Live r={SOME} /> },
    ]} />
  );
}
