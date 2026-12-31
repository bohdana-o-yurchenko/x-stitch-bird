"use client";

import { useState } from "react";
import { IconButton, PickList, type PickRow } from "../../kit";
import { CLOSE, COLOURS, FABRICS } from "../pickSamples";
import { SampleBoard } from "../StateBoard";

const PICTURE = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 40' width='32' height='40'><rect width='32' height='40' fill='#f6efe0'/><path d='M8 28h16v2H8zM12 18h8v8h-8z' fill='#b3202c'/></svg>")}`;

/** `make`: what is typed can be added. */
function Live({ rows, start, q = "", look, size, columns, make, label = "Кольори", testId }: { rows: PickRow[]; start?: string; q?: string; look?: "menu" | "plain" | "match"; size?: "lg" | "sm"; columns?: boolean; make?: boolean; label?: string; testId?: string }) {
  const [at, setAt] = useState(start), [typed, setTyped] = useState(q);
  const menu = look === "menu", shown = menu ? rows.filter((r) => `${r.code} ${r.title ?? ""}`.toLowerCase().includes(typed.toLowerCase())) : rows;
  return (
    <PickList label={label} look={look} size={size} columns={columns} rows={shown} chosen={at} onPick={setAt} testId={testId} none="Нічого не знайдено"
      search={menu ? { label: "Пошук кольорів", clearLabel: "Очистити", value: typed, onChange: setTyped, testId: testId && `${testId}-search` } : undefined}
      create={make && typed ? { label: `Додати «${typed}»`, onPick: () => {} } : undefined} />
  );
}

export function PickListExample() {
  return (
    <SampleBoard items={[
      { name: "Open, one chosen", width: 320, draw: <Live look="menu" rows={COLOURS} start="310" testId="live-pick" /> },
      { name: "Nothing found", width: 320, draw: <Live look="menu" rows={COLOURS} q="9999" /> },
      { name: "Nothing in it yet", width: 240, draw: <PickList size="sm" label="Кольори" onPick={() => {}} rows={[]} none="У цьому бренді ще немає кольорів" noneArt="empty" /> },
      { name: "A new brand", width: 320, draw: <Live look="menu" rows={[]} q="Gamma" make label="Бренди" /> },
      { name: "Designs", width: 320, draw: <PickList look="menu" label="Дизайни" onPick={() => {}} rows={[{ id: "1", code: "Лелеки над озером", picture: PICTURE, note: "24 кольори" }, { id: "2", code: "Човен", picture: PICTURE, note: "18 кольорів" }]} /> },
      { name: "Touch: the same list in a sheet", width: 380, draw: <Live look="menu" size="lg" rows={COLOURS} start="310" /> },
      { name: "Inside a dialog: how close, how much", width: 400, draw: <Live rows={CLOSE} start="Anchor 9046" testId="live-close" /> },
      { name: "Inside a dialog: fabrics", width: 400, draw: <Live rows={FABRICS} start="Zweigart Aida 14 ct, White" /> },
      { name: "In a sheet: how close, how much", width: 380, draw: <Live size="lg" rows={CLOSE} start="Anchor 9046" /> },
      { name: "In the key form: codes in a column", width: 320, draw: <Live size="sm" columns rows={COLOURS} start="310" testId="live-columns" /> },
      { name: "Its buttons there all the time: brands", width: 240, draw: <PickList size="sm" toolsShown label="Бренди" chosen="DMC" onPick={() => {}} testId="live-tools" rows={["DMC", "Anchor", "Madeira"].map((b) => ({ id: b, code: b, tools: b === "DMC" ? undefined : <IconButton icon="x" size="sm" variant="quiet" label={`Прибрати ${b}`} onClick={() => {}} /> }))} /> },
      { name: "In the material panel: close colours", width: 300, draw: <Live look="match" rows={CLOSE} /> },
    ]} />
  );
}
