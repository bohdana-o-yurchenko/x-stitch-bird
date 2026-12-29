"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { amountLanes, readAmount, type Amount, type AmountKind } from "@/core/stash/amount";
import { cx, formatNumber, Icon, useFloatHost, useSlide } from "../kit";
import s from "./amountKnob.module.css";

type Lane = "whole" | "part";
interface Held {
  lane: Lane | null;
  at: number;
  /** It has been away from the button: let go there, it is a change of mind, not a tap. */
  went: boolean;
  /** Where the lanes stand. */
  right: number;
  middle: number;
  high: number;
  cell: number;
}

/** Its words: "3 skeins", and what is loose, "+ 5.5 m". */
export function useAmountWords() {
  const t = useTranslations("stash");
  const locale = useLocale();
  return (kind: AmountKind, { whole, part }: Amount): { big: string; small: string } => {
    const n = (x: number) => formatNumber(x, locale), loose = `${n(part)}\u00a0${t(kind === "thread" ? "metreMark" : "unitWord_bead", { n: part })}`;
    if (!whole) return { big: part ? loose : "", small: "" };
    return { big: `${n(whole)}\u00a0${t(kind === "thread" ? "unitWord_skein" : kind === "bead" ? "unitWord_pack" : "unitWord_gram", { n: whole })}`, small: part ? `+ ${loose}` : "" };
  };
}

/** What moves the amount, and how it is typed: a row's `AmountKnob`. */
export interface AmountKnobProps {
  kind: AmountKind;
  /** The thing's code: many of these stand in a list. */
  what: string;
  amount: Amount;
  /** How much is in a pack, a skein. */
  pack?: number;
  metres?: number;
  /** The colour, and what is written on it: the number slid to. */
  hex?: string;
  ink?: string;
  /** Exactly so much. */
  /** `typed`: a number written out, not slid to. */
  onSet: (a: Amount, typed?: boolean) => void;
  /** One more, one less: a skein (a pack, 5 g), or a small step (1 m, 30 beads). */
  onStep: (by: 1 | -1, small: boolean) => void;
  /** A tap opens the buttons instead of adding one (touch), and whether they are open. */
  onOpen?: () => void;
  open?: boolean;
  /** Typed, read and left by Enter (Shift: back): where the keys go then; else back to the button. */
  onEntered?: (button: HTMLButtonElement, by: 1 | -1) => void;
  /** Typed so that it can't be read: said in the row. */
  onUnread?: (example: string | null) => void;
  /** Held in a state on the parts' page. */
  sample?: { held?: { lane: Lane; at: number }; typing?: string };
  testId?: string;
}

/**
 * How much there is, on one button: a press adds one, pressed and slid — up is so many skeins exactly, down the metres of the
 * open one. ↑ ↓ a skein, ← → a metre, a digit or "…" types it, Escape drops what was typed.
 */
export function AmountKnob({ kind, what, amount, pack, metres, hex, ink = "#fff", onSet, onStep, onOpen, open, onEntered, onUnread, sample, testId = "amount" }: AmountKnobProps): ReactNode {
  const t = useTranslations("stash");
  const locale = useLocale();
  const words = useAmountWords();
  const host = useFloatHost();
  const button = useRef<HTMLButtonElement>(null), lanes = useRef<Partial<Record<Lane, HTMLDivElement | null>>>({});
  const [held, setHeld] = useState<Held | null>(null);
  const [typed, setTyped] = useState<string | null>(null);
  const dropped = useRef(false), misread = useRef(false);
  const offers = amountLanes(kind, pack);
  /** "…" ends the wholes: any other amount is typed. */
  const cells: Record<Lane, readonly (number | null)[]> = { whole: [...offers.whole, null], part: offers.part };
  const slid = held?.lane ? cells[held.lane][held.at] : (sample?.held && cells[sample.held.lane][sample.held.at]);
  const lane = held?.lane ?? sample?.held?.lane ?? null;
  const to: Amount = typeof slid !== "number" ? amount : lane === "whole" ? { whole: slid, part: 0 } : { whole: amount.whole, part: slid };
  const now = words(kind, to), none = !to.whole && !to.part;
  const n = (x: number) => formatNumber(x, locale);
  const tap = () => (onOpen ? onOpen() : onStep(1, false));
  const type = (text: string) => {
    onUnread?.(null);
    setTyped(text);
  };
  const asTyped = [amount.whole ? n(amount.whole) : "", amount.part ? n(amount.part) + t(kind === "thread" ? "metreMark" : "unitWord_bead", { n: amount.part }) : ""].filter(Boolean).join(" + ") || "0";

  const slide = useSlide({
    onStart: (el) => {
      const b = el.getBoundingClientRect(), w = document.documentElement.clientWidth;
      const cell = Math.min(41, (Math.min(w, 412) - 84) / 8), wide = cell * cells.whole.length + 64;
      setHeld({ lane: null, at: -1, went: false, right: Math.max(8, Math.min(w - b.right, w - wide - 8)), middle: b.top + b.height / 2, high: b.height, cell });
    },
    onMove: (x, y) => {
      if (!held) return;
      const next: Lane | null = y < held.middle - 20 ? "whole" : y > held.middle + 20 && cells.part.length ? "part" : null;
      let at = -1, near = Infinity;
      if (next) [...(lanes.current[next]?.querySelectorAll("[data-cell]") ?? [])].forEach((c, i) => {
        const b = c.getBoundingClientRect(), far = Math.abs(x - b.left - b.width / 2);
        if (far < near) [near, at] = [far, i];
      });
      if (next !== held.lane || at !== held.at) setHeld({ ...held, lane: next, at, went: held.went || !!next });
    },
    onEnd: () => {
      const was = held;
      setHeld(null);
      if (!was?.lane) return !!was?.went;
      if (typeof slid === "number") {
        if (to.whole !== amount.whole || to.part !== amount.part) onSet(to);
      } else type(asTyped);
      return true;
    },
    onCancel: () => setHeld(null),
    onTap: tap,
  });
  const keys = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const step = { ArrowUp: [1, false], ArrowDown: [-1, false], ArrowRight: [1, true], ArrowLeft: [-1, true] }[e.key] as [1 | -1, boolean] | undefined;
    if (!step && !/^\d$/.test(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    if (step) onStep(...step);
    else type(e.key);
  };
  const done = (text: string) => {
    setTyped(null);
    if (dropped.current) return void (dropped.current = false);
    const read = readAmount(text, kind, { metres, pack });
    misread.current = !read;
    if (!read) return onUnread?.(t(`try_${kind}`));
    if (read.whole !== amount.whole || read.part !== amount.part) onSet(read, true);
  };

  const typing = typed ?? sample?.typing;
  if (typing !== undefined) return (
    <input className={cx(s.knob, s.typing)} aria-label={t("amountOf", { what })} value={typing} data-testid={`${testId}-typed`} autoComplete="off" maxLength={24}
      ref={(el) => {
        // once, as it comes: what was there is replaced, a digit already typed is gone on from
        if (!el || el.dataset.ready || sample) return;
        el.dataset.ready = "1";
        el.focus();
        if (typing === asTyped) el.select();
      }}
      onChange={(e) => type(e.target.value)} onBlur={(e) => done(e.target.value)}
      onKeyDown={(e) => {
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
      }} />
  );

  const one = t(kind === "gram" ? "step_grams5" : kind === "bead" ? "step_pack" : "step_skein");
  const up = t(`lane_whole_${kind}`), down = t(kind === "thread" ? "lane_part_thread" : "lane_part_bead");
  const how = `${onOpen ? t("knobOpen") : t("knobAdd", { one })} ${cells.part.length ? t("knobSlide", { up, down }) : t("knobSlideUp", { up })}`;
  const said = [now.big, now.small].filter(Boolean).join(" ") || t("none");
  const holding = !!held || !!sample?.held;
  const row = (l: Lane, word: string) => (
    <div ref={(el) => void (lanes.current[l] = el)} className={cx(s.lane, s[l])}
      style={held ? { position: "fixed", right: held.right, top: l === "whole" ? Math.max(4, held.middle - held.high / 2 - 58) : Math.min(window.innerHeight - 56, held.middle + held.high / 2 + 6), "--cell": `${held.cell}px` } as React.CSSProperties : undefined}>
      <span className={s.unit}>{word}</span>
      {cells[l].map((x, i) => (
        <span key={i} data-cell className={cx(s.cell, lane === l && (held ? held.at : sample?.held?.at) === i ? s.hit : x !== null && x === amount[l] && (l === "whole" || !!x) && s.now)} style={{ "--c": hex, "--on": ink } as React.CSSProperties}>{x === null ? "…" : x === 0.5 ? "½" : x}</span>
      ))}
    </div>
  );
  const both = <>{row("whole", up)}{cells.part.length > 0 && row("part", down)}</>;
  return (
    <>
      <button ref={button} type="button" className={cx(s.knob, none && s.none, holding && s.held)} aria-label={`${what}: ${said}`} aria-expanded={onOpen ? !!open : undefined} title={holding ? undefined : how} data-testid={testId} {...slide} onKeyDown={keys}>
        {none ? <Icon name="plus" size="sm" /> : <><b>{now.big}</b>{now.small && <small>{now.small}</small>}</>}
        <svg className={s.sign} viewBox="0 0 10 18" aria-hidden><path d="M2 6.5 5 3l3 3.5M2 11.5 5 15l3-3.5" /></svg>
      </button>
      {held ? createPortal(<div aria-hidden data-testid="amount-lanes">{both}</div>, host ?? document.body) : sample?.held && <div aria-hidden className={s.shown}>{both}</div>}
    </>
  );
}
