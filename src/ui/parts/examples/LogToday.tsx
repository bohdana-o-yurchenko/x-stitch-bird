"use client";

import { useState } from "react";
import { LogToday } from "../../common/LogToday";
import { SampleBoard } from "../StateBoard";

const DONE = 3900, TOTAL = 4100;

/** It works: what was added is said under it. */
function Live({ value = "", percent, busy, row, word, size, noTotal }: { value?: string; percent?: boolean; busy?: boolean; row?: boolean; word?: "side" | "top"; size?: "lg"; noTotal?: boolean }) {
  const [v, setV] = useState(value);
  const [by, setBy] = useState<"crosses" | "percent">(percent ? "percent" : "crosses");
  const [said, setSaid] = useState("");
  const n = Number(v.replace(",", ".")) || 0, adds = by === "percent" ? Math.max(0, Math.round((TOTAL * n) / 100) - DONE) : n;
  return (<>
    <LogToday value={v} onChange={setV} by={by} onBy={noTotal ? undefined : (b) => { setBy(b); setV(""); }} adds={adds} busy={busy} row={row} word={word} size={size} onAdd={() => { setSaid(`+${adds}`); setV(""); }} />
    <output data-testid="log-said" hidden={!said}>{said}</output>
  </>);
}

export function LogTodayExample() {
  return (
    <SampleBoard items={[
      { name: "In a panel or a sheet: the title says it", width: 332, draw: <Live /> },
      { name: "+100 pressed: it adds to the amount", width: 332, draw: <Live value="100" /> },
      { name: "By percent: what it comes to", width: 332, draw: <Live percent value="96" /> },
      { name: "By percent, not more than before", width: 332, draw: <Live percent value="90" /> },
      { name: "Saving", width: 332, draw: <Live value="100" busy /> },
      { name: "Its size isn't known: no percent", width: 332, draw: <Live noTotal /> },
      { name: "Phone, on the project's page", width: 380, draw: <Live word="top" size="lg" /> },
      { name: "Phone, 360 wide", width: 328, draw: <Live word="top" size="lg" value="110" /> },
      { name: "Tablet, on the project's page", width: 538, draw: <Live word="side" size="lg" /> },
      { name: "Laptop, on the project's page: one line", width: 760, draw: <Live row word="side" /> },
    ]} />
  );
}
