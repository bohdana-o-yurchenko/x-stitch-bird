"use client";

import { ColourTable, type ColourTableRow } from "../../common/ColourTable";
import { CutSelect } from "../../common/CutSelect";
import { SourceChip, type MenuItem } from "../../kit";
import { Posed, SampleBoard } from "../StateBoard";

const none = () => {};
const menu: MenuItem[] = [{ label: "Замінити кольором…", icon: "replace", onClick: none }, { label: "Уже куплено", icon: "bag", onClick: none }];
const from = (label: string) => <SourceChip label={label} title="Звідки береться" items={[{ label: "З набору", onClick: none }, { label: "Із запасів", onClick: none }]} />;
const other = <>є, але для <a href="#eye">«Волове очко»</a> (№ 3)</>;
const ROWS: ColourTableRow[] = [
  { id: "1", hex: "#C72B3B", code: "DMC 321", title: "Red", need: "12 м", under: "2 мотки", source: from("З набору"), states: [{ kind: "ok", text: "є" }], menu },
  { id: "2", hex: "#C72B3B", code: "DMC 321", title: "Red", need: "12 м", under: "2 мотки", source: from("Набір + ще"), states: [{ kind: "ok", text: "Відкладено для цього" }], note: "+4 м понад набір", menu },
  { id: "3", hex: "#565656", code: "DMC 3799", title: "Pewter Gray Very Dark", was: { code: "DMC 413", back: none }, need: "6 м", under: "1 моток", source: from("Із запасів"), states: [{ kind: "ok", text: "є в запасі" }], menu },
  { id: "4", hex: "#FFBF57", code: "DMC 742", title: "Tangerine Light", need: "5 м", under: "1 моток", source: from("Із запасів"), states: [{ kind: "miss", text: "бракує 5 м" }], note: other, menu },
  { id: "5", hex: "#06E3E6", code: "DMC 3846", title: "Light Bright Turquoise", need: "8 м", under: "1 моток", source: from("Із запасів"), states: [{ kind: "way", text: "8 м в дорозі" }, { kind: "miss", text: "бракує 4 м" }], note: "2 замовлення", menu },
  { id: "6", code: "Моя нитка 7", title: "з ринку", need: "3 м", under: "1 моток", source: from("Із запасів"), states: [{ kind: "miss", text: "бракує 3 м" }], menu },
];
const AIDA = { cloth: true, hex: "#FBFBF8", code: "Zweigart Aida 14 ct", title: "White", need: "30 × 40 см", menu };
const FABRICS: ColourTableRow[] = [
  { id: "a", cloth: true, code: "Будь-яка тканина 14 ct", copy: false, need: "30 × 40 см", act: { label: "Вибрати тканину…", press: none }, menu },
  { id: "b", ...AIDA, states: [{ kind: "ok", text: "є в запасі" }], note: "відріз 50 × 50 см" },
  { id: "c", ...AIDA, cut: <CutSelect label="Відріз для замовлення" value="35x50" choices={["35x50", "50x70"]} onChange={none} testId="cut" />, states: [{ kind: "miss", text: "бракує 30 × 40 см" }], note: "відріз 25 × 35 см — замалий" },
  { id: "d", ...AIDA, wait: "Шукаємо відріз…" },
];

export function ColourTableExample() {
  return (
    <SampleBoard items={[
      { name: "From the kit, both, replaced, for another, on its way, no colour known", width: 960, draw: <Posed as={["hover"]} on="li"><ColourTable label="Муліне" rows={ROWS} testId="live-table" /></Posed> },
      { name: "Fabrics: not chosen, enough, too small a piece, being looked for", width: 960, draw: <ColourTable label="Тканина" rows={FABRICS} /> },
      { name: "A project that can’t be changed", width: 960, draw: <ColourTable read label="Муліне" rows={[ROWS[0]!, ROWS[4]!]} testId="live-read" /> },
      { name: "The ready ones folded", width: 960, draw: <ColourTable label="Муліне" rows={ROWS.slice(3, 5)} more={{ label: "3 готові кольори", rows: ROWS.slice(0, 3) }} testId="live-folded" /> },
    ]} />
  );
}
