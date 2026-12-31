"use client";

import { useState } from "react";
import type { MirrorFromCentre } from "@/core/transform/wholeChart";
import { MirrorFromView } from "../../dialogs/simple/MirrorFromView";
import { Frame, SampleBoard } from "../StateBoard";

const none = () => {};

function Sample({ full }: { full?: boolean }) {
  const [dir, setDir] = useState<MirrorFromCentre>(full ? "quad" : "leftToRight");
  return <MirrorFromView dir={dir} setDir={setDir} targetFull={!!full} mirror={none} onClose={none} />;
}

export function MirrorFromExample() {
  return (
    <SampleBoard items={[
      { name: "A half to the other", width: 580, draw: <Frame height={440} dim><Sample /></Frame> },
      { name: "The rest has stitches", width: 580, draw: <Frame height={480} dim><Sample full /></Frame> },
    ]} />
  );
}
