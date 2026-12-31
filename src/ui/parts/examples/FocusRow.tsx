"use client";

import { FocusRow } from "../../common/FocusRow";
import { LogButton } from "../../common/LogButton";
import { ProjectLine } from "../../common/ProjectLine";
import { NIGHT, PICTURE } from "../samples";
import { SampleBoard } from "../StateBoard";

const row = (name: string, src: string | null, share: number, testId?: string) => (
  <FocusRow href="/projects" name={name} label={`Відкрити «${name}»`} src={src} share={share} line={<ProjectLine cut need="бракує 4" rest={["≈ 1 день"]} />} action={<LogButton size="lg" onClick={() => {}} testId={testId && `${testId}-log`} />} testId={testId} />
);

export function FocusRowExample() {
  return (
    <SampleBoard items={[
      { name: "Phone", width: 380, draw: row("Лелеки над озером", PICTURE, 0.95, "focus") },
      { name: "Long name, not started", width: 380, draw: row("Дуже довга назва вишивки — лелеки над озером", NIGHT, 0) },
      { name: "Without a picture", width: 380, draw: row("Sampler 2", null, 0.4) },
    ]} />
  );
}
