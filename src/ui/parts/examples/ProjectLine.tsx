"use client";

import { ProjectLine } from "../../common/ProjectLine";
import { SampleBoard } from "../StateBoard";

export function ProjectLineExample() {
  return (
    <SampleBoard items={[
      { name: "Something is missing", width: 300, draw: <ProjectLine need="бракує 4" rest={["VDV", "≈ 1 день"]} testId="line" /> },
      { name: "On the phone, with the percent", width: 300, draw: <ProjectLine need="бракує 2" rest={["8 %", { text: "≈ 24 дні", title: "За звичним темпом" }]} /> },
      { name: "Nothing is missing", width: 300, draw: <ProjectLine rest={["Dimensions", "усе є"]} /> },
      { name: "Want to stitch: nothing is set aside, so quiet", width: 300, draw: <ProjectLine rest={["VDV", "бракувало б 7"]} /> },
      { name: "A status in it has its sign", width: 300, draw: <ProjectLine status="active" rest={["відкладено 20 м"]} /> },
      { name: "No room: the quiet part is cut", width: 200, draw: <ProjectLine cut need="бракує 124" rest={["≈ 124 дні вишивання"]} testId="line-cut" /> },
    ]} />
  );
}
