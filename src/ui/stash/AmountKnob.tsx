"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { answer, cx, Icon, useDevice, useFloatHost } from "../kit";
import { AmountColumnsView } from "./AmountColumnsView";
import type { AmountKnobProps } from "./amountKnobProps";
import { AmountLanesView } from "./AmountLanesView";
import { useAmountColumns } from "./useAmountColumns";
import { useAmountLanes } from "./useAmountLanes";
import { useAmountTyping } from "./useAmountTyping";
import { useAmountWords } from "./useAmountWords";
import s from "./amountKnob.module.css";

export type { AmountKnobProps } from "./amountKnobProps";

const STEPS: Record<string, [1 | -1, boolean]> = { ArrowUp: [1, false], ArrowDown: [-1, false], ArrowRight: [1, true], ArrowLeft: [-1, true] };

/**
 * How much there is, on one button: a press adds one. On the laptop, held and slid, it adds (up) and takes (down): a skein, a
 * metre, half a metre, and how many (`useAmountColumns`); on touch it is slid to an exact amount (`useAmountLanes`).
 * ↑ ↓ a skein, ← → a metre, a digit types it, on the laptop + and − too; Escape drops what was typed.
 */
export function AmountKnob(p: AmountKnobProps): ReactNode {
  const { kind, what, hex, ink = "#fff", onStep, onOpen, open, testId = "amount" } = p;
  const t = useTranslations("stash");
  const words = useAmountWords();
  const host = useFloatHost();
  const button = useRef<HTMLButtonElement>(null);
  const laptop = useDevice() === "laptop";
  const typing = useAmountTyping(p, laptop, button);
  const lanes = useAmountLanes(p, typing.start, () => (onOpen ? onOpen() : onStep(1, false)));
  const columns = useAmountColumns(p, () => {
    if (button.current) answer(button.current);
    onStep(1, false);
  });
  const held = laptop ? columns : lanes;
  if (typing.field) return <input className={cx(s.knob, s.typing)} aria-label={t("amountOf", { what })} data-testid={`${testId}-typed`} autoComplete="off" maxLength={24} {...typing.field} />;

  const keys = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const step = STEPS[e.key];
    if (!step && !typing.begins(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    if (step) onStep(...step);
    else typing.start(e.key);
  };
  const now = words(kind, held.to), none = !held.to.whole && !held.to.part, said = [now.big, now.small].filter(Boolean).join(" ") || t("none");
  const one = t(kind === "gram" ? "step_grams5" : kind === "bead" ? "step_pack" : "step_skein");
  const hint = laptop ? columns.hint : `${onOpen ? t("knobOpen") : t("knobAdd", { one })} ${lanes.hint}`;
  const float = laptop ? columns.float && <AmountColumnsView {...columns.float} hex={hex} ink={ink} /> : lanes.float && <AmountLanesView {...lanes.float} hex={hex} ink={ink} />;
  const inPlace = laptop ? !columns.float?.box : !lanes.float?.fixed;
  return (
    <>
      <button ref={button} type="button" className={cx(s.knob, laptop && s.slides, none && s.none, held.lit && s.held)} aria-label={`${what}: ${said}`} aria-expanded={onOpen ? !!open : undefined} title={held.held ? undefined : hint} data-testid={testId} {...held.handlers} onKeyDown={keys}>
        {none ? <Icon name="plus" size="sm" /> : <><b>{now.big}</b>{now.small && <small>{now.small}</small>}</>}
        <svg className={s.sign} viewBox="0 0 10 18" aria-hidden><path d="M2 6.5 5 3l3 3.5M2 11.5 5 15l3-3.5" /></svg>
      </button>
      {float && (inPlace ? float : createPortal(float, host ?? document.body))}
    </>
  );
}
