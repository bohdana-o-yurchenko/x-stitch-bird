"use client";

import { Button, IconButton, Tooltip } from "../../kit";
import { SampleBoard } from "../StateBoard";

export function TooltipExample() {
  return (
    <SampleBoard items={[
      { name: "Over an icon", width: 260, draw: <Tooltip>Прибрати зі списку покупок</Tooltip> },
      { name: "With its key", width: 260, draw: <Tooltip keys={["⇧R"]}>Заповнений прямокутник</Tooltip> },
      { name: "A long one wraps", width: 260, draw: <Tooltip>Бракує для «Лелеки над озером» і «Sampler 5»</Tooltip> },
      { name: "Point at one", draw: (
        <>
          <IconButton icon="pencil" label="Малювати (P)" /> <IconButton icon="undo" label="Повернути (⌘Z)" disabled /> <Button title="Усі запаси одним файлом">Експорт</Button>
        </>
      ) },
      { name: "Among the editor’s signs it comes sooner", draw: <span data-hints="quick"><IconButton icon="eraser" label="Гумка (E)" /></span> },
    ]} />
  );
}
