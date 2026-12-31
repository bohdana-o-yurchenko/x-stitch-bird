"use client";

import { MoreMenu } from "../../kit";
import { menuItems, menuKnobs } from "./menuItems";
import { definePlay, flag, text, width } from "./play";

export const MoreMenuPlay = definePlay({
  knobs: { label: text("Ще для «Sampler 2»"), of: text("Sampler 2"), top: text(), row: flag(), ...menuKnobs, width: width(320) },
  draw: ({ label, of, top, row, ...rows }) => (
    <div data-row style={{ position: "relative", padding: "12px 56px 12px 0" }}>
      Sampler 2 <MoreMenu row={row} label={label} of={of || undefined} top={top ? <span>{top}</span> : undefined} items={menuItems(rows)} />
    </div>
  ),
});
