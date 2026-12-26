"use client";

import { MatchMeter } from "../../kit";
import { SampleBoard } from "../StateBoard";

export function MatchMeterExample() {
  return (
    <SampleBoard items={[
      { name: "By the chart", draw: <MatchMeter level="chart" label="За таблицею відповідників" /> },
      { name: "Very close", draw: <MatchMeter level={3} label="Дуже близький" /> },
      { name: "Close", draw: <MatchMeter level={2} label="Близький" /> },
      { name: "Rough", draw: <MatchMeter level={1} label="Приблизний" /> },
    ]} />
  );
}
