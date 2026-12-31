"use client";

import { Choices } from "../../kit";
import { Posed, SampleBoard } from "../StateBoard";

const go = () => {};
const designs = { key: "designs", icon: "grid", title: "З моїх дизайнів", hint: "Дизайн, створений чи перенабраний тут: його кольори й кількості пораховано.", onClick: go } as const;
const file = { key: "file", icon: "file", title: "З файлу дизайну", hint: ".xbird, .oxs чи .xsd: кольори й хрестики порахуються.", onClick: go } as const;
const none = { key: "none", icon: "box", title: "Не в пташечці", hint: "Набір чи паперовий дизайн: фото, тканина, муліне й бісер вручну.", onClick: go } as const;

export function ChoicesExample() {
  return (
    <SampleBoard items={[
      { name: "Hovered, not available, one that loses something", width: 380, draw: (
        <Posed as={["hover"]} on="button:nth-child(2)">
          <Choices label="Новий проєкт" items={[{ ...designs, hint: "Ще немає дизайнів", disabled: true }, file, none, { key: "drop", icon: "trash", title: "Замінити без збереження", hint: "«Синичка» зникне з цього браузера.", danger: true, onClick: go }]} />
        </Posed>
      ) },
      { name: "Focus", width: 380, draw: <Posed as={["focus"]} on="button:nth-child(1)"><Choices label="Новий проєкт" items={[file, none]} /></Posed> },
      { name: "Reading the file: the others wait", width: 380, draw: <Choices label="Новий проєкт" items={[designs, { ...file, busy: true }, none]} /> },
    ]} />
  );
}
