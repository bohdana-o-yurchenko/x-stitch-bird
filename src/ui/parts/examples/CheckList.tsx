"use client";

import { useState } from "react";
import { nextUnmarked } from "@/core/readerCheck/next";
import { oxsSuite } from "@/core/readerCheck/oxsSuite";
import type { CheckSuite, Mark, Marks } from "@/core/readerCheck/types";
import { CheckList } from "../../readerCheck/CheckList";
import { SampleBoard } from "../StateBoard";

/** The first numbers of the .oxs check, marked and picked in place. */
export function LiveCheck({ size = 8, marks: begin = {}, picked = null }: { size?: number; marks?: Marks; picked?: number | null }) {
  const [suite] = useState<CheckSuite>(oxsSuite);
  const shown = { ...suite, items: suite.items.slice(0, size) };
  const [marks, setMarks] = useState(begin), [selected, setSelected] = useState(picked === null ? null : (shown.items[picked - 1]?.id ?? null));
  const mark = (id: string, m: Mark | null) => {
    const now = { ...marks };
    if (m) now[id] = m;
    else delete now[id];
    setMarks(now);
    if (m?.v === "ok") setSelected(nextUnmarked(shown.items, id, now)?.id ?? null);
  };
  return <div style={{ display: "flex", flexDirection: "column", height: 420, background: "var(--panel)" }}><CheckList suite={shown} marks={marks} selected={selected} onSelect={setSelected} onMark={mark} lang="uk" /></div>;
}

export function CheckListExample() {
  return (
    <SampleBoard items={[
      { name: "Nothing picked", width: 372, draw: <LiveCheck /> },
      { name: "Picked: its row is the card; the marked are quieter", width: 372, draw: <LiveCheck size={20} picked={3} marks={{ dmc310: { v: "ok" }, dmcWhite: { v: "issue" } }} /> },
      { name: "Issues, with a note", width: 372, draw: <LiveCheck picked={2} marks={{ dmc310: { v: "ok" }, dmcWhite: { v: "issue", note: "Нитка є, назви немає" } }} /> },
    ]} />
  );
}
