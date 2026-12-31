"use client";

import type { PatternSummary } from "@/editor/types";
import { InUseRow, usesListClass } from "../../common/InUseRow";
import { ProjectLine } from "../../common/ProjectLine";
import { UsesList } from "../../common/UsesList";
import { NIGHT, PICTURE } from "../samples";
import { Posed, SampleBoard } from "../StateBoard";

const DESIGN = { id: "p1", name: "Зимова сова", w: 80, h: 100 } as PatternSummary;
const preview = async () => NIGHT;
const list = (title: string, items: PatternSummary[] | null, instead?: React.ReactNode) => <UsesList title={title} items={items} empty="Поки немає в жодному моєму проєкті." preview={preview} testId="uses" instead={instead} />;
const projects = (
  <ul className={usesListClass}>
    <InUseRow href="/projects" name="Лелеки над озером" src={PICTURE} line={<ProjectLine status="active" rest={["відкладено 20 м"]} />} />
    <InUseRow href="/projects" name="Sampler 5" src={null} line={<ProjectLine status="planned" need="бракує 8 м" rest={["12 м"]} />} />
  </ul>
);

export function UsesListExample() {
  return (
    <SampleBoard items={[
      { name: "Projects, one hovered", width: 300, draw: <Posed as={["hover"]} on="li:first-child a">{list("У моїх проєктах", null, projects)}</Posed> },
      { name: "Designs", width: 300, draw: list("У моїх дизайнах", [DESIGN]) },
      { name: "Loading", width: 300, draw: list("У моїх дизайнах", null) },
      { name: "None", width: 300, draw: list("У моїх дизайнах", []) },
      { name: "Couldn’t be read", width: 300, draw: <UsesList title="У моїх дизайнах" items={null} failed onRetry={() => {}} empty="" preview={preview} testId="uses" /> },
    ]} />
  );
}
