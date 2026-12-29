"use client";

import { BuyButtons } from "../../common/BuyButtons";
import type { ButtonSize } from "../../kit";
import { choice, definePlay, flag, text, width } from "./play";

export const BuyButtonsPlay = definePlay({
  knobs: {
    what: text("DMC 321"),
    size: choice<ButtonSize>({ sm: 1, md: 1, lg: 1 }, "md"),
    list: flag(),
    wide: flag(),
    under: flag(),
    busy: flag(),
    done: flag(),
    disabled: flag(),
    width: width(360),
  },
  draw: ({ what, list, busy, done, ...v }) => (
    <BuyButtons {...v} what={what || undefined} onList={list ? () => {} : undefined} onOrdered={{ press: () => {}, busy, done }} onBought={{ press: () => {} }} />
  ),
});
