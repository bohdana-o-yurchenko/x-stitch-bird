"use client";

import { HelpLink } from "../../common/HelpLink";
import { SampleBoard, StateBoard } from "../StateBoard";

export function HelpLinkExample() {
  return (
    <>
      <StateBoard states={["Normal", "Hover", "Focus", "Pressed"]} rows={[{ name: "Laptop", draw: () => <HelpLink to="projects#queue" /> }]} />
      <SampleBoard items={[{ name: "Right after a name", draw: <h2 style={{ margin: 0, font: "var(--type-section)" }}>Проєкти<HelpLink to="projects#queue" /></h2> }]} />
    </>
  );
}
