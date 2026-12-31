"use client";

import { ColourTable, type ColourTableRow } from "../../common/ColourTable";
import type { StateKind } from "../../common/StateCell";
import { SourceChip } from "../../kit";
import { choice, definePlay, flag, number, text, width } from "./play";

export const ColourTablePlay = definePlay({
  height: 320,
  knobs: {
    label: text("Муліне"),
    of: choice<"floss" | "bead" | "fabric">({ floss: 1, bead: 1, fabric: 1 }, "floss"),
    rows: number(2, { min: 1, max: 5 }),
    state: choice<StateKind>({ ok: 1, way: 1, miss: 1, free: 1, listed: 1 }, "ok"),
    stateText: text("є в запасі"),
    need: text("12 м"),
    under: text("2 мотки"),
    note: text(),
    source: flag(true),
    replaced: flag(),
    act: flag(),
    wait: text(),
    menu: flag(true),
    read: flag(),
    folded: flag(),
    width: width(960),
  },
  draw: ({ label, of, rows, state, stateText, need, under, note, source, replaced, act, wait, menu, read, folded }) => {
    const row = (i: number): ColourTableRow => ({
      id: String(i),
      ...(of === "fabric" ? { cloth: true, hex: "#FBFBF8", code: "Zweigart Aida 14 ct", title: "White" } : of === "bead" ? { round: true, hex: "#EADFC3", code: `Mill Hill 0012${i}`, title: "Cream" } : { hex: "#C72B3B", code: `DMC 32${i}`, title: "Red" }),
      need, under: under || undefined, note: note || undefined, wait: wait || undefined,
      source: source ? <SourceChip label="З набору" title="Звідки береться" items={[{ label: "Із запасів", onClick: () => {} }]} /> : undefined,
      was: replaced && i === 0 ? { code: "DMC 413", back: () => {} } : undefined,
      states: stateText ? [{ kind: state, text: stateText }] : undefined,
      act: act && i === 0 ? { label: "Вибрати тканину…", press: () => {} } : undefined,
      menu: menu ? [{ label: "Уже куплено", icon: "bag", onClick: () => {} }] : undefined,
    });
    const all = Array.from({ length: rows }, (_, i) => row(i));
    return <ColourTable label={label} read={read} rows={folded ? all.slice(-1) : all} more={folded ? { label: `${rows} готові`, rows: all.slice(0, -1) } : undefined} />;
  },
});
