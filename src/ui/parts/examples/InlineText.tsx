"use client";

import { useState } from "react";
import { InlineText } from "../../common/InlineText";
import { Posed, SampleBoard } from "../StateBoard";
import type { Pose } from "../poses";

function Text({ start = "Лелеки над озером", maker, testId }: { start?: string; maker?: boolean; testId?: string }) {
  const [value, setValue] = useState(start);
  return (
    <InlineText canEdit value={value} label={maker ? "Виробник" : "Назва"} placeholder={maker ? "+ виробник" : undefined} required={!maker} testId={testId}
      choices={maker ? { list: ["VDV", "Dimensions", "Чарівна Мить"], what: "maker" } : undefined} onSave={async (v) => setValue(v)} />
  );
}
const posed = (as: Pose[]) => <Posed as={as} on="button"><Text /></Posed>;

export function InlineTextExample() {
  return (
    <SampleBoard items={[
      { name: "Normal", width: 280, draw: <Text testId="live-name" /> },
      { name: "Hover", width: 280, draw: posed(["hover"]) },
      { name: "Focus", width: 280, draw: posed(["focus"]) },
      { name: "A page’s name", width: 460, draw: <h1 style={{ margin: 0, font: "var(--type-page)" }}><Text /></h1> },
      { name: "Nothing yet", width: 280, draw: <Text maker start="" testId="live-maker" /> },
      { name: "A long one", width: 280, draw: <Text start="Затишний зимовий вечір біля каміна з котом та книжкою" /> },
      { name: "Only to read", width: 280, draw: <InlineText canEdit={false} value="Лелеки над озером" label="Назва" onSave={async () => {}} /> },
    ]} />
  );
}
