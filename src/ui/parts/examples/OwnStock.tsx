"use client";

import { useState } from "react";
import { OwnStock, type StockStep } from "../../common/OwnStock";
import { Posed, SampleBoard } from "../StateBoard";

const none = () => {};
const NAMES = [["skein", "моток", 8], ["metre", "1 м", 1], ["half", "0,5 м", 0.5]] as const, BEADS = [["pack", "пакет"], ["scrap", "30 шт"]] as const, GRAMS = [["grams5", "5 г"], ["grams10", "10 г"], ["scrap", "30 шт"]] as const;
const steps = (of: readonly (readonly [string, string, ...unknown[]])[], add: boolean, disabled = false): StockStep[] => of.map(([id, label]) => ({ id, label, title: `${add ? "Додати" : "Забрати"} ${label}`, disabled, onClick: none }));
const need = (have: number, coming: number, missing: number, right: string) => ({ parts: { have, coming, missing }, label: "Треба для проєктів", left: `Треба ${have + coming + missing} м`, right });
const words = (m: number) => [Math.floor(m / 8) && `${Math.floor(m / 8)} ${Math.floor(m / 8) === 1 ? "моток" : "мотки"}`, m % 8 && `${String(m % 8).replace(".", ",")} м`].filter(Boolean).join(" + ");

function Live() {
  const [m, setM] = useState(8);
  const of = (sign: 1 | -1) => NAMES.map(([id, label, by]): StockStep => ({ id, label, title: `${sign > 0 ? "Додати" : "Забрати"} ${label}`, disabled: sign < 0 && !m, onClick: () => setM(Math.max(0, m + sign * by)) }));
  return <div data-testid="live-stock"><OwnStock amount={words(m)} less={of(-1)} more={of(1)} /></div>;
}
const PIECES = [["25 × 35 см", "вільний"], ["35 × 50 см", "для «Маки»"], ["50 × 70 см", "вільний"]].map(([size, note], i) => ({ id: size!, size: size!, note: note!, remove: i === 1 ? undefined : { label: `Прибрати відріз ${size}`, press: none } }));
const CUTS = [{ w: 25, h: 35 }, { w: 35, h: 50 }, { w: 50, h: 70 }];

export function OwnStockExample() {
  return (
    <SampleBoard items={[
      { name: "Enough", width: 260, draw: <OwnStock amount="3 мотки" meter={need(20, 0, 0, "вистачає, лишиться 4 м")} less={steps(NAMES, false)} more={steps(NAMES, true)} /> },
      { name: "None: − is off", width: 260, draw: <OwnStock meter={need(0, 0, 12, "бракує 12 м")} less={steps(NAMES, false, true)} more={steps(NAMES, true)} /> },
      { name: "On its way", width: 260, draw: <OwnStock meter={need(0, 8, 0, "8 м в дорозі")} less={steps(NAMES, false, true)} more={steps(NAMES, true)} /> },
      { name: "No project needs it", width: 260, draw: <Live /> },
      { name: "Hover", width: 260, draw: <Posed as={["hover"]} on="[data-testid=add-skein]"><OwnStock amount="1 моток + 2 м" less={steps(NAMES, false)} more={steps(NAMES, true)} /></Posed> },
      { name: "Read-only", width: 260, draw: <OwnStock amount="3 мотки" meter={need(20, 0, 0, "вистачає")} /> },
      { name: "Beads", width: 260, draw: <OwnStock amount="3 пакети" less={steps(BEADS, false)} more={steps(BEADS, true)} /> },
      { name: "Beads by weight, another name", width: 260, draw: <OwnStock label="Мої запаси, 10/0" amount="20 г + 30 шт" less={steps(GRAMS, false)} more={steps(GRAMS, true)} /> },
      { name: "Fabric: its pieces", width: 300, draw: <div data-testid="live-pieces"><OwnStock amount="3 відрізи" pieces={PIECES} cuts={CUTS} onAdd={none} /></div> },
      { name: "Fabric: another size", width: 300, draw: <OwnStock own cuts={CUTS} onAdd={none} /> },
    ]} />
  );
}
