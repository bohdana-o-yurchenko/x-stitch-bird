"use client";

import { Tooltips } from "../../common/Tooltips";
import { Button, IconButton, Tooltip } from "../../kit";
import { SampleBoard } from "../StateBoard";

export function TooltipExample() {
  return (
    <>
      <Tooltips />
      <SampleBoard items={[
        { name: "Over an icon", width: 260, draw: <Tooltip>Прибрати зі списку покупок</Tooltip> },
        { name: "With its key", width: 260, draw: <Tooltip keys={["⇧R"]}>Заповнений прямокутник</Tooltip> },
        { name: "A long one wraps", width: 260, draw: <Tooltip>Бракує для «Лелеки над озером» і «Sampler 5»</Tooltip> },
        { name: "Point at one", draw: (
          <>
            <IconButton icon="pencil" label="Малювати (P)" /> <IconButton icon="undo" label="Повернути (⌘Z)" disabled /> <Button title="Усі запаси одним файлом">Експорт</Button>
          </>
        ) },
      ]} />
    </>
  );
}
