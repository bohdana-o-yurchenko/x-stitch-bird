"use client";

import { Meter } from "../../kit";
import { SampleBoard } from "../StateBoard";

export function MeterExample() {
  return (
    <SampleBoard items={[
      { name: "Stock", width: 250, draw: <Meter label="Скільки є" value={62} left="є 12 м" right="відкладено 20 м" /> },
      { name: "With what’s coming", width: 250, draw: <Meter label="Скільки є" value={50} coming={25} left="є 12 м" right="в дорозі 8 м" /> },
      { name: "Progress", width: 250, draw: <Meter label="Прогрес" value={95} words="above" left="3 900 з 4 100" right="95 %" /> },
      { name: "Thin, in a row", width: 250, draw: <Meter label="Прогрес" size="thin" value={40} /> },
      { name: "Storage, over 75 %", width: 250, draw: <Meter label="Місце" limit value={84} left="126 з 150 МБ" right="84 %" /> },
      { name: "Storage, full", width: 250, draw: <Meter label="Місце" limit value={100} left="150 з 150 МБ" right="немає місця" /> },
      { name: "A project’s own bar, 12 px", width: 250, draw: <Meter label="Матеріали" size="big" value={3} coming={1} max={8} left="Готово 3 з 8" right="1 в дорозі, бракує: 4" hints={{ value: "Готово 3 з 8", coming: "В дорозі: 1", missing: "Бракує: 4" }} /> },
      { name: "What takes the room, with its legend", width: 360, draw: <Meter label="Місце" words="head" size="big" limit max={2048} value={1810} left="Місце" right={<><b>1 810</b> з 2 048 МБ</>} split={[{ label: "Дизайни і фото", value: 1210 }, { label: "Файли проєктів", value: 600 }]} /> },
      { name: "The name and the amount above", width: 360, draw: <Meter label="Дизайни" words="head" value={212} max={500} left="Дизайни" right={<><b>212</b> з 500</>} /> },
      { name: "Checked: some of it isn’t fine", width: 360, draw: <Meter label="Перевірено" size="big" value={25} wrong={2} max={75} /> },
      { name: "What the last day added", width: 360, draw: <Meter label="Прогрес" size="big" value={95} was={76} /> },
      { name: "Progress, with a quiet word", width: 360, draw: <Meter label="Прогрес" words="main" size="big" value={95} left={<><b>3 900</b> з 4 100 <em>+800 сьогодні</em></>} right={<>95 <small>%</small></>} /> },
    ]} />
  );
}
