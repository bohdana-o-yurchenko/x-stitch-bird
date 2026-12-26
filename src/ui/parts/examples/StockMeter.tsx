"use client";

import { StockMeter } from "../../kit";
import { SampleBoard } from "../StateBoard";

const some = { have: 16, coming: 16, missing: 28 }, hints = { value: "Є 16 з 60 м", coming: "В дорозі 16 м, 2 мотки", missing: "Бракує 28 м ≈ 4 мотки" };

export function StockMeterExample() {
  return (
    <SampleBoard items={[
      { name: "Not enough", width: 176, draw: <StockMeter label="DMC 321" parts={{ have: 4, coming: 0, missing: 8 }} hints={{ value: "Є 4 з 12 м", missing: "Бракує 8 м ≈ 1 моток" }} /> },
      { name: "None yet", width: 176, draw: <StockMeter label="DMC 321" parts={{ have: 0, coming: 0, missing: 12 }} hints={{ missing: "Бракує 12 м ≈ 2 мотки" }} /> },
      { name: "Enough", width: 176, draw: <StockMeter label="DMC 321" parts={{ have: 20, coming: 0, missing: 0 }} hints={{ value: "Вистачає: треба 20 м, лишиться 4 м" }} /> },
      { name: "All on its way", width: 176, draw: <StockMeter label="DMC 321" parts={{ have: 0, coming: 8, missing: 0 }} hints={{ coming: "В дорозі 8 м, 1 моток" }} /> },
      { name: "Some of each", width: 176, draw: <StockMeter label="DMC 321" parts={some} hints={hints} testId="stock-some" /> },
      { name: "No project needs it: no bar", width: 176, draw: <StockMeter label="DMC 321" parts={null} /> },
      { name: "With its words", width: 290, draw: <StockMeter label="DMC 321" look="words" parts={{ have: 4, coming: 0, missing: 8 }} left="Треба 12 м" right="бракує 8 м" /> },
      { name: "In a row on touch", width: 290, draw: <StockMeter label="DMC 321" look="line" parts={{ have: 4, coming: 0, missing: 8 }} right="бракує 8 м" /> },
    ]} />
  );
}
