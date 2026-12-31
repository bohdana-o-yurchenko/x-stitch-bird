"use client";

import { InlineName } from "../../common/InlineName";
import { choice, definePlay, flag, Opener, text, width } from "./play";

export const InlineNamePlay = definePlay({
  height: 160,
  knobs: {
    label: text("Назва набору"),
    add: text("+ Зберегти як набір…"),
    brands: flag(),
    size: choice<"sm" | "md" | "lg">({ sm: 1, md: 1, lg: 1 }, "md"),
    error: flag(),
    disabled: flag(),
    width: width(260),
  },
  // with no `add` words the box stands there at once and takes the focus: so it opens from a button
  draw: ({ add, brands, ...v }) => {
    const box = (close?: () => void) => <InlineName key={add} {...v} add={add || undefined} brands={brands ? ["DMC", "Anchor"] : undefined} onDone={() => close?.()} onCancel={close} />;
    return add ? box() : <Opener label="Назвати">{box}</Opener>;
  },
});
