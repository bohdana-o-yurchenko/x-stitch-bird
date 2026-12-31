"use client";

import { useState, type ComponentProps } from "react";
import { QuickFilters, type QuickFilter } from "../../common/QuickFilters";
import { Posed, SampleBoard } from "../StateBoard";
import type { Pose } from "../poses";

const STASH: [string, number][] = [["У запасах", 8], ["Купити", 1], ["В дорозі", 1], ["Відкладені", 1], ["Вільні", 7], ["Закінчились", 0]], MINE: [string, number][] = [["Лише мої", 1], ["У моїх дизайнах", 3]];
type Rest = Partial<ComponentProps<typeof QuickFilters>>;

function Live({ of = STASH, start = [], one, wait, id = "f", ...rest }: { of?: [string, number][]; start?: number[]; one?: boolean; wait?: boolean; id?: string } & Rest) {
  const [on, setOn] = useState(start);
  const items = of.map(([label, count], i): QuickFilter => ({ id: `${id}-${i}`, label, count: wait ? "…" : count, on: on.includes(i), set: (to) => setOn(to ? (one ? [i] : [...on, i]) : on.filter((x) => x !== i)) }));
  return <QuickFilters title="Запаси" icon="spool" items={items} {...rest} />;
}
const posed = (as: Pose[]) => <Posed as={as} on="label:nth-of-type(2)"><Live /></Posed>;

export function QuickFiltersExample() {
  return (
    <SampleBoard items={[
      { name: "Rest", width: 208, draw: <Live /> },
      { name: "Hover", width: 208, draw: posed(["hover"]) },
      { name: "One on: the others turn off", width: 208, draw: <Live one start={[1]} id="one" testId="live-one" /> },
      { name: "Counts not known yet", width: 208, draw: <Live wait id="wait" testId="live-wait" /> },
      { name: "Not about the stash: each on its own", width: 208, draw: <Live title="Фільтри" icon="filter" of={MINE} start={[1]} id="mine" testId="live-mine" /> },
      { name: "On, and nothing under it: can be turned off", width: 208, draw: <Live title="Фільтри" icon="filter" of={[["Лише мої", 1], ["У моїх дизайнах", 0]]} start={[1]} id="zero" testId="live-zero" /> },
      { name: "Phone, in Filters: chips", width: 380, draw: <Live title={undefined} label="Запаси" look="chips" size="lg" one start={[1]} id="chip" testId="live-chips" /> },
      { name: "Phone: switches", width: 380, draw: <Live title={undefined} label="Статус" size="lg" of={[["Вишиваю", 5], ["На паузі", 1], ["Заплановано", 1], ["Завершено", 0]]} start={[0, 1, 2, 3]} id="st" /> },
    ]} />
  );
}
