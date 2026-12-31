"use client";

import { useRef, useState, type ChangeEvent, type FocusEvent, type KeyboardEvent, type RefObject } from "react";
import { useLocale, useTranslations } from "next-intl";
import { readAmount, readTyped } from "@/core/stash/amount";
import { formatNumber } from "../kit";
import type { AmountKnobProps } from "./amountKnobProps";

/**
 * An amount typed over its button: "2" is exactly two; with `signs` "+3m" adds and "−1m" takes. Enter saves it, Escape drops
 * it, what can't be read is said by the row.
 */
export function useAmountTyping({ kind, amount, pack, metres, onSet, onTyped, onEntered, onUnread, sample }: AmountKnobProps, signs: boolean, button: RefObject<HTMLButtonElement | null>) {
  const t = useTranslations("stash");
  const locale = useLocale();
  const [typed, setTyped] = useState<string | null>(null);
  const dropped = useRef(false), misread = useRef(false);
  const n = (x: number) => formatNumber(x, locale);
  const asTyped = [amount.whole ? n(amount.whole) : "", amount.part ? n(amount.part) + t(kind === "thread" ? "metreMark" : "unitWord_bead", { n: amount.part }) : ""].filter(Boolean).join(" + ") || "0";
  const start = (text = asTyped) => {
    onUnread?.(null);
    setTyped(text);
  };
  const done = (text: string) => {
    setTyped(null);
    if (dropped.current) return void (dropped.current = false);
    const of = { metres, pack }, exact = signs ? null : readAmount(text, kind, of), read = signs ? readTyped(text, kind, of) : exact && { by: 0 as const, amount: exact };
    misread.current = !read;
    if (!read) return onUnread?.(t(`try_${kind}`));
    if (read.by) return onTyped(read.by, read.amount);
    if (read.amount.whole !== amount.whole || read.amount.part !== amount.part) onSet(read.amount);
  };
  const text = typed ?? sample?.typing;
  return {
    start,
    /** A key on the button that begins it. */
    begins: (key: string) => (signs ? /^[\d+\-−]$/ : /^\d$/).test(key),
    /** The field's; null: nothing is typed. */
    field: text === undefined ? null : {
      value: text,
      ref: (el: HTMLInputElement | null) => {
        // once, as it comes: what was there is replaced, a digit already typed is gone on from
        if (!el || el.dataset.ready || sample) return;
        el.dataset.ready = "1";
        el.focus();
        if (text === asTyped) el.select();
      },
      onChange: (e: ChangeEvent<HTMLInputElement>) => start(e.target.value),
      onBlur: (e: FocusEvent<HTMLInputElement>) => done(e.target.value),
      onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
        e.stopPropagation();
        if (e.key !== "Enter" && e.key !== "Escape") return;
        const entered = e.key === "Enter", by = e.shiftKey ? -1 : 1;
        dropped.current = !entered;
        e.currentTarget.blur();
        requestAnimationFrame(() => {
          const b = button.current;
          b?.focus();
          if (b && entered && !misread.current) onEntered?.(b, by);
        });
      },
    },
  };
}
