"use client";

import { Figures, type Figure } from "../../common/Figures";
import { SampleBoard } from "../StateBoard";

const YEAR: Figure[] = [
  { icon: "stitch", value: "18 814", label: "хрестиків" }, { icon: "done", value: "3", label: "завершено" }, { icon: "cal", value: "96", label: "днів вишивання" },
  { icon: "checks", value: "14", label: "днів поспіль найбільше" }, { icon: "stats", value: "196", label: "в середньому на день" }, { icon: "clock", value: "120", label: "за годину" },
];

export function FiguresExample() {
  return (
    <SampleBoard items={[
      { name: "On touch, two in a line", width: 380, draw: <Figures rows={YEAR} /> },
      { name: "Side panel, one under another", width: 240, draw: <Figures look="list" rows={YEAR} /> },
      { name: "Side panel, seven digits", width: 208, draw: <div data-testid="long-number"><Figures look="list" rows={[{ icon: "stitch", value: "1 218 974", label: "хрестиків" }, { icon: "done", value: "112", label: "завершено" }]} /></div> },
      { name: "In the middle of a dialog", width: 496, draw: <Figures look="row" rows={[{ value: "4 100", label: "хрестиків" }, { value: "6", label: "днів вишивання" }, { value: "14", label: "годин за роботою" }]} /> },
      { name: "On a wide page, in a line", width: 700, draw: <Figures look="tiles" rows={[{ value: "30 295", label: "разом" }, { value: "22 649", label: "кліки" }, { value: "7 646", label: "скорочення" }, { value: "12", label: "функції" }]} /> },
    ]} />
  );
}
