"use client";

import { useState, type ReactNode } from "react";
import { CutSelect } from "../../common/CutSelect";
import { GetRow } from "../../common/GetRow";
import { useBuyStepper } from "../../common/useBuyStepper";
import { Stepper, useDevice, type MenuItem } from "../../kit";
import { Posed, SampleBoard } from "../StateBoard";

const none = () => {};
const menu: MenuItem[] = [{ label: "Перейменувати", icon: "edit", onClick: none }, { label: "Прибрати", icon: "trash", danger: true, onClick: none }];
const buy = { onOrdered: none, onBought: none, onReceived: none, menu };
const list = (label: string, rows: ReactNode, testId?: string) => <ul aria-label={label} style={{ margin: 0, padding: 0, listStyle: "none" }} data-testid={testId}>{rows}</ul>;
const RED = { hex: "#C72B3B", code: "DMC 321", title: "Red" }, TURQUOISE = { hex: "#06E3E6", code: "DMC 3846", title: "Light Bright Turquoise" };
const AIDA = { cloth: true, hex: "#FBFBF8", code: "Zweigart Aida 14 ct", title: "White" }, ANY = { cloth: true, code: "Будь-яка тканина 14 ct", copy: false, title: "", note: <>спершу <a href="#fabric">виберіть тканину</a></> };

const Cut = (p: { value: string; choices: string[]; onChange: (v: string) => void }) => <CutSelect {...p} size={useDevice() === "laptop" ? "md" : "lg"} testId="cut" />;
function Many() {
  const [n, setN] = useState(2);
  return <Stepper wide size={useDevice() !== "laptop" ? "lg" : "md"} value={n} min={1} onStep={(d) => setN(n + d)} label="Скільки замовити" labels={{ dec: "Менше", inc: "Більше" }} testId="live-many" />;
}
/** In Buy: skeins or packs, as a project's page has them. */
function Get({ of, unit = "skeins", start = 2, min = 1 }: { of: string; unit?: "skeins" | "packs"; start?: number; min?: number }) {
  const [n, onChange] = useState(start), stepper = useBuyStepper();
  return <Stepper wide size={useDevice() !== "laptop" ? "lg" : "sm"} {...stepper({ n, unit, step: 1, min, label: of, onChange })} />;
}

export function GetRowExample() {
  return (
    <SampleBoard items={[
      { name: "In Buy: ordered, or bought at once", width: 760, draw: list("Купити", <>
        <GetRow {...buy} thing={AIDA} need="50 × 55 см" under="треба 30 × 40 см" />
        <GetRow {...buy} thing={RED} need="2 мотки" under="12 м" amount={<Get of="DMC 321" />} testId="live-get" />
        <GetRow {...buy} thing={{ hex: "#FFBF57", code: "DMC 742", title: "Tangerine Light", note: <>є, але для <a href="#eye">«Волове очко»</a> (№ 3)</> }} need="1 моток" under="5 м" amount={<Get of="DMC 742" start={1} />} />
        <GetRow {...buy} thing={{ hex: "#EADFC3", round: true, code: "Mill Hill 00123", title: "Cream" }} need="2 пакети" under="300 бусин" amount={<Get of="Mill Hill 00123" unit="packs" />} />
        <GetRow {...buy} thing={{ title: "Рамка 30 × 40" }} />
      </>) },
      { name: "Ordered, just bought", width: 760, draw: list("Купити", <>
        <GetRow {...buy} state="way" thing={TURQUOISE} need="1 моток" under="8 м" amount={<Get of="DMC 3846" start={1} min={0} />} testId="live-way" />
        <GetRow {...buy} onBought={{ press: none, done: true }} thing={RED} need="2 мотки" under="12 м" amount={<Get of="DMC 321" />} testId="live-bought" />
      </>) },
      { name: "The fabric is not chosen yet", width: 760, draw: list("Купити", <GetRow thing={ANY} under="треба 30 × 40 см" />) },
      { name: "In All: only what it is, one hovered", width: 760, draw: <Posed as={["hover"]} on="li:nth-child(2)">{list("Інше", <>
        <GetRow view="all" thing={{ title: "Рамка 30 × 40" }} kind="miss" word="бракує" menu={menu} testId="live-all" />
        <GetRow view="all" thing={{ title: "Шарм «пташка»" }} kind="way" word="в дорозі" menu={menu} />
        <GetRow view="all" thing={{ title: "Підставка" }} kind="ok" word="Маю" menu={menu} />
      </>)}</Posed> },
      { name: "A project that can’t be changed", width: 760, draw: list("Купити", <><GetRow {...buy} read thing={RED} need="2 мотки" under="12 м" testId="live-read" /><GetRow read view="all" thing={{ title: "Рамка 30 × 40" }} kind="miss" word="бракує" menu={menu} /></>) },
      { name: "The shopping list", width: 960, draw: list("Замовлення", <>
        <GetRow {...buy} view="order" thing={{ ...RED, mark: "коробка 2" }} kind="miss" word="бракує 12 м" wordNote="для «Лелеки над озером»" amount={<Many />} testId="live-order-row" />
        <GetRow {...buy} view="order" thing={AIDA} kind="miss" word="бракує 30 × 40 см" amount={<Cut value="35x50" choices={["35x50", "50x70"]} onChange={none} />} />
        <GetRow {...buy} view="order" state="way" thing={TURQUOISE} kind="way" word="1 моток в дорозі" wordNote="замовлено 22 грудня" />
      </>) },
      { name: "Narrow: what is done goes under the words", width: 560, draw: <>
        {list("Купити вузько", <><GetRow {...buy} thing={AIDA} need="50 × 55 см" under="треба 30 × 40 см" testId="live-narrow" /><GetRow {...buy} state="way" thing={TURQUOISE} need="1 моток" under="8 м" amount={<Get of="DMC 3846" start={1} min={0} />} /></>)}
        {list("Інше вузько", <GetRow view="all" thing={{ title: "Рамка 30 × 40" }} kind="miss" word="бракує" menu={menu} />)}
        {list("Замовлення вузько", <GetRow {...buy} view="order" thing={{ ...RED, mark: "коробка 2" }} kind="miss" word="бракує 12 м" wordNote="для «Лелеки над озером»" amount={<Many />} testId="live-order-narrow" />)}
      </> },
    ]} />
  );
}
