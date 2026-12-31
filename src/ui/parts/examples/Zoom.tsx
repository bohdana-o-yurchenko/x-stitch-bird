"use client";

import { useState } from "react";
import { Zoom } from "../../common/Zoom";
import { SampleBoard } from "../StateBoard";

const STEPS = [25, 50, 100, 200, 400];
function Live({ start = 100, ...rest }: { start?: number } & Partial<Parameters<typeof Zoom>[0]>) {
  const [at, setAt] = useState(start);
  const step = (d: number) => setAt(STEPS[STEPS.indexOf(at) + d]!);
  return <Zoom percent={at} min={at === 25} max={at === 400} onOut={() => step(-1)} onIn={() => step(1)} onFit={() => setAt(100)} {...rest} />;
}

export function ZoomExample() {
  return (
    <SampleBoard items={[
      { name: "In the editor: with its keys", draw: <Live keys /> },
      { name: "On a page: a chart", draw: <Live testId="live-zoom" start={50} /> },
      { name: "A PDF: by its width", draw: <Live fit="width" /> },
      { name: "The smallest", draw: <Live start={25} /> },
      { name: "The largest", draw: <Live start={400} /> },
    ]} />
  );
}
