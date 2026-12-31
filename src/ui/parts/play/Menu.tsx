"use client";

import { Menu } from "../../kit";
import { menuItems, menuKnobs } from "./menuItems";
import { definePlay, flag, number, optionalIcon, some, text } from "./play";

export const MenuPlay = definePlay({
  knobs: {
    label: text("Порядок"),
    name: text(),
    title: text(),
    of: text("Sampler 2"),
    sign: optionalIcon(),
    top: text(),
    menuWidth: number(0, { max: 480, step: 20 }),
    match: flag(),
    context: flag(),
    disabled: flag(),
    ...menuKnobs,
  },
  draw: ({ label, name, title, of, sign, top, menuWidth, match, context, disabled, ...rows }) => (
    <Menu label={label} name={name || undefined} title={title || undefined} of={of || undefined} sign={some(sign)} top={top ? <span>{top}</span> : undefined} width={menuWidth || undefined}
      match={match} context={context} disabled={disabled} items={menuItems(rows)} />
  ),
});
