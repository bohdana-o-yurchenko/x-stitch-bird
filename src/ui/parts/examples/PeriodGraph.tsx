"use client";

import { useState } from "react";
import { PeriodGraph, type GraphBar, type Pointed } from "../../charts/PeriodGraph";
import { seriesColour } from "../../charts/series";
import { Tile, Tiles } from "../../common/Tiles";
import { inThem, NOVEMBER, years } from "../graphSamples";
import { PICTURE } from "../samples";
import { SampleBoard } from "../StateBoard";

const Still = ({ bars, at = null, label = "Хрестиків за день" }: { bars: GraphBar[]; at?: Pointed; label?: string }) => <PeriodGraph label={label} bars={bars} series={inThem(bars)} pointed={at} onPoint={() => {}} />;

/** The graph and its tiles, one state above both. */
function Live() {
  const [at, setAt] = useState<Pointed>(null), who = inThem(NOVEMBER);
  return (
    <div data-testid="live-period">
      <PeriodGraph label="Хрестиків за день" bars={NOVEMBER} series={who} pointed={at} onPoint={setAt} testId="period-graph" />
      <Tiles close onLeave={() => setAt(null)}>
        {who.map((w) => {
          const on = at && ("series" in at ? at.series === w.key : NOVEMBER.find((b) => b.key === at.bar)?.values.has(w.key));
          return <Tile key={w.key} href="/projects" src={PICTURE} title={w.name} label={w.name} sub="340 хрестиків, 6 днів" mark={seriesColour(w.colour)} square pointed={!at ? undefined : !on ? "pale" : "series" in at ? "ring" : undefined}
            onPoint={(is) => setAt(is ? { series: w.key } : null)} testId={`tile-${w.key}`} />;
        })}
      </Tiles>
    </div>
  );
}

export function PeriodGraphExample() {
  return (
    <SampleBoard items={[
      { name: "A month, with its projects", width: 1076, draw: <Live /> },
      { name: "A project is pointed at", width: 1076, draw: <Still bars={NOVEMBER} at={{ series: "tit" }} /> },
      { name: "A day is pointed at", width: 1076, draw: <Still bars={NOVEMBER} at={{ bar: "d16" }} /> },
      { name: "A year", width: 1076, draw: <Still bars={years(1)} label="Хрестиків за місяць" /> },
      { name: "All time, two years", width: 1076, draw: <Still bars={years(2)} label="Хрестиків за місяць" /> },
      { name: "All time, twelve years", width: 1076, draw: <Still bars={years(12)} at={{ bar: "2020-3" }} label="Хрестиків за місяць" /> },
      { name: "Narrow, the numbers only of what is pointed at", width: 640, draw: <Still bars={NOVEMBER} at={{ bar: "d21" }} /> },
      { name: "Narrower, fewer days named", width: 400, draw: <Still bars={NOVEMBER} /> },
    ]} />
  );
}
