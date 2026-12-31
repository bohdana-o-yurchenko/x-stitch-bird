"use client";

import { OrderButton } from "../../common/OrderButton";
import type { ButtonSize } from "../../kit";
import { choice, definePlay, flag, text, width } from "./play";

export const OrderButtonPlay = definePlay({
  knobs: {
    step: choice<"order" | "got" | "bought">({ order: 1, got: 1, bought: 1 }, "order"),
    what: text("DMC 321"),
    amount: text(),
    size: choice<ButtonSize>({ sm: 1, md: 1, lg: 1 }, "md"),
    primary: flag(),
    more: flag(),
    half: flag(),
    wide: flag(),
    busy: flag(),
    done: flag(),
    disabled: flag(),
    width: width(280),
  },
  draw: ({ what, amount, primary, busy, done, ...v }) => <OrderButton {...v} what={what || undefined} amount={amount || undefined} variant={primary ? "primary" : undefined} onPress={{ press: () => {}, busy, done }} />,
});
