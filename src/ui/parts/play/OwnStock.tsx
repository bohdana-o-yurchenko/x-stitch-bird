"use client";

import { OwnStock, type StockStep } from "../../common/OwnStock";
import { definePlay, flag, number, text, width } from "./play";

export const OwnStockPlay = definePlay({
  height: 320,
  knobs: {
    label: text(),
    amount: text("3 мотки"),
    meter: flag(true),
    have: number(16),
    coming: number(0),
    missing: number(4),
    less: flag(true),
    more: flag(true),
    lessOff: flag(),
    pieces: flag(),
    add: flag(),
    own: flag(),
    width: width(300),
  },
  draw: ({ label, amount, meter, have, coming, missing, less, more, lessOff, pieces, add, own }) => {
    const steps = (word: string, disabled: boolean): StockStep[] => [["skein", "моток"], ["metre", "1 м"]].map(([id, name]) => ({ id: id!, label: name!, title: `${word} ${name}`, disabled, onClick: () => {} }));
    return (
      <OwnStock label={label || undefined} amount={amount || undefined} own={own}
        meter={meter ? { parts: { have, coming, missing }, label: "Треба для проєктів", left: `Треба ${have + coming + missing} м`, right: missing ? `бракує ${missing} м` : "вистачає" } : undefined}
        less={less ? steps("Забрати", lessOff) : undefined} more={more ? steps("Додати", false) : undefined}
        pieces={pieces ? [{ id: "1", size: "35 × 50 см", note: "вільний", remove: { label: "Прибрати відріз", press: () => {} } }] : undefined}
        cuts={add ? [{ w: 25, h: 35 }, { w: 50, h: 70 }] : undefined} onAdd={add ? () => {} : undefined} />
    );
  },
});
