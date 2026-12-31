"use client";

import { BUILT_IN_SPECIALS } from "@/core/specials/specials";
import { SpecialDiagram } from "../../common/SpecialDiagram";
import { SampleBoard } from "../StateBoard";

const smyrna = BUILT_IN_SPECIALS.find((d) => d.id === "smyrna2")!, rhodes = BUILT_IN_SPECIALS.find((d) => d.id.startsWith("rhodes"))!;

export function SpecialDiagramExample() {
  return (
    <SampleBoard items={[
      ...BUILT_IN_SPECIALS.map((d) => ({ name: d.id, width: 144, draw: <SpecialDiagram w={d.w} h={d.h} lines={d.lines} /> })),
      { name: "Large: the stitch’s panel", width: 220, draw: <SpecialDiagram w={rhodes.w} h={rhodes.h} lines={rhodes.lines} size="lg" /> },
      { name: "In the editor: a step picked, one being drawn", width: 480, draw: <SpecialDiagram w={smyrna.w} h={smyrna.h} lines={smyrna.lines} size="xl" lit={(i) => i === 2} draft={{ x1: 0, y1: 0, x2: 1.72, y2: 2 }} /> },
      { name: "Nothing yet", width: 480, draw: <SpecialDiagram w={2} h={2} lines={[]} size="xl" /> },
    ]} />
  );
}
