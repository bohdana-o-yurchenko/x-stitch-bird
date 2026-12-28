"use client";

import { useState } from "react";
import { IconButton, PickList, Swatch, type PickRow } from "../../kit";
import { SampleBoard } from "../StateBoard";

const PICTURE = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 40' width='32' height='40'><rect width='32' height='40' fill='#f6efe0'/><path d='M8 28h16v2H8zM12 18h8v8h-8z' fill='#b3202c'/></svg>")}`;
const colour = (code: string, title: string, hex: string, more?: Partial<PickRow>): PickRow => ({ id: code, code, title, sample: <Swatch hex={hex} />, ...more });
const COLOURS = [colour("321", "Red", "#C72B3B", { note: "2 мотки" }), colour("3846", "Light Bright Turquoise", "#06E3E6"), colour("310", "Black", "#000000"), colour("936", "Avocado Green Very Dark", "#4C5826")];
const CLOSE = [colour("Anchor 9046", "Christmas Red", "#C41E3A", { level: 3, levelLabel: "Дуже близький", note: "вільно 16 м", strong: true }), colour("CXC 321", "Red", "#C62C3C", { level: 3, levelLabel: "Дуже близький", note: "купити" }), colour("DMC 304", "Red Medium", "#BF2A38", { level: 2, levelLabel: "Близький", note: "вільно 4 м", strong: true })];
const cloth = (code: string, sub: string, hex: string): PickRow => ({ id: code, code, sub, sample: <Swatch size="row" cloth hex={hex} /> });
const FABRICS = [cloth("DMC Aida 14 ct, 712 Cream", "Аїда", "#FFFDF4"), cloth("Zweigart Aida 14 ct, White", "Аїда", "#FBFBF8"), cloth("Zweigart Lugana 25 ct, 101 Antique White", "Рівномірка", "#F3EDDD")];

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
