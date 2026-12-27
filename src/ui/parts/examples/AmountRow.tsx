"use client";

import { useState } from "react";
import { AmountRow } from "../../common/AmountRow";
import { SampleBoard } from "../StateBoard";

const RED = { hex: "#C72B3B", label: "DMC 321", name: "Red" }, bin = { label: "Прибрати DMC 321", press: () => {} };
function Left() {
  const [n, setN] = useState(3);
  return <AmountRow colour={RED} stepper={{ value: n, onStep: (d) => setN(n + d), label: "Лишилось DMC 321", labels: { dec: "Менше", inc: "Більше" }, unit: "м", testId: "live-left" }} />;
}
function Typed() {
  const [v, setV] = useState("2");
  return <AmountRow testId="live-amount" colour={RED} field={{ value: v, onChange: setV, unit: "м", label: "Скільки DMC 321" }} onRemove={bin} />;
}

export function AmountRowExample() {
  return (
    <SampleBoard items={[
      { name: "A thread, beads: a field and the bin", width: 420, draw: <><Typed /><AmountRow colour={{ hex: "#EDE4CF", round: true, label: "Mill Hill 00123", name: "Cream" }} field={{ value: "300", onChange: () => {}, unit: "бус.", label: "Скільки Mill Hill 00123" }} onRemove={bin} /></> },
      { name: "What is left: − and +", width: 420, draw: <Left /> },
      { name: "A price", width: 420, draw: <AmountRow what="DMC" field={{ value: "42", onChange: () => {}, label: "Ціна DMC" }} per="₴ / моток" /> },
    ]} />
  );
}
