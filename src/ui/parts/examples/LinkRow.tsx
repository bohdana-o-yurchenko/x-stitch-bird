"use client";

import { LinkRow, PictureRow } from "../../common/LinkRow";
import { Button } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import type { Pose } from "../poses";
import { PICTURE } from "../samples";
import { Posed, SampleBoard } from "../StateBoard";

const go = () => {};
const help = (as: Pose[]) => <Posed as={as}><LinkRow icon="help" title="Довідка" onClick={go} /></Posed>;

export function LinkRowExample() {
  const size = useFormFactor() === "laptop" ? "md" : "lg";
  return (
    <SampleBoard items={[
      { name: "Leads somewhere: one line, two lines", width: 340, draw: <div>
        <LinkRow icon="help" title="Довідка" href="/help" testId="link-help" />
        <LinkRow icon="cloud" title="Синхронізація" sub="Синхронізовано, 14:20" onClick={go} testId="link-sync" />
        <LinkRow icon="code" title="Вихідний код" sub="Вільне ПЗ, AGPL-3.0" onClick={go} />
      </div> },
      { name: "Something is wrong there", width: 340, draw: <LinkRow icon="cloud" title="Синхронізація" sub="1 проблема" bad onClick={go} /> },
      { name: "Pointed at", width: 340, draw: help(["hover"]) },
      { name: "Focus", width: 340, draw: help(["focus"]) },
      { name: "Pressed", width: 340, draw: help(["hover", "press"]) },
      { name: "A picture and its one button", width: 340, draw: <div><PictureRow src={PICTURE} title="Лелеки над озером" action={<Button size={size}>Замінити</Button>} /><PictureRow src={null} title="Дуже довга назва вишивки — лелеки над озером" action={<Button size={size}>Замінити</Button>} /></div> },
    ]} />
  );
}
