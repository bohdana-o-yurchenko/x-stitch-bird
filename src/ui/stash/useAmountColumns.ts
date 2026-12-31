"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Amount } from "@/core/stash/amount";
import { formatNumber, useSlide } from "../kit";
import type { AmountKnobProps, HeldAmount } from "./amountKnobProps";
import { aimAt, COLUMN, lineStart, overButton, sameAim, SIGN, slideBox, slideWidth, type Aim, type Side, type SlideBox } from "./slideAim";

/** ms: held this long the columns open by themselves; let go sooner than `QUICK`, without a slide, it was a press. */
const OPENS = 130, QUICK = 350;

interface Press {
  box: SlideBox;
  aim: Aim | null;
  at: number;
  /** The columns are there. */
  open: boolean;
  /** It has been away from the button: let go there, it is a change of mind. */
  went: boolean;
}

export interface ColumnCell {
  label: string;
  look: "hit" | "dim" | "none" | null;
}
/** One side of the button: the line of first steps, and the further steps of the chosen column. */
export interface ColumnsSide {
  side: Side;
  /** Off to the side: nothing is chosen. */
  off: boolean;
  /** px from the button's middle. */
  start: number;
  cells: ColumnCell[];
  further: { left: number; high: number; cells: ColumnCell[] } | null;
}

/**
 * The amount held and slid along its columns (StockRow on the canvas): up adds, down takes, sideways is what, farther is how
 * many. A quick press is one more. Off to the side, back on the button, Escape, or held without a slide: nothing changes.
 */
export function useAmountColumns({ kind, amount, slide, onSlide, sample }: AmountKnobProps, tap: () => void) {
  const t = useTranslations("stash");
  const locale = useLocale();
  const { columns } = slide;
  const press = useRef<Press | null>(null), stop = useRef<(() => void) | null>(null);
  const [shown, setShown] = useState<{ box: SlideBox | null; aim: Aim | null } | null>(null);
  /** What was chosen, till the stash has it: the button never goes back for a moment. */
  const [kept, setKept] = useState<Amount | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const depth = (side: Side, c: number) => (side === "up" ? columns[c]!.counts.length : slide.depth(c));
  const chosen = (a: Aim | null) => (a && !a.off && a.at < depth(a.side, a.column) ? a : null);
  const by = (side: Side) => (side === "up" ? 1 : -1);
  const release = () => {
    const p = press.current;
    stop.current?.();
    press.current = null;
    setShown(null);
    return p;
  };
  const handlers = useSlide({
    onStart: (el) => {
      const p: Press = { box: slideBox(el.getBoundingClientRect(), columns.length, { width: document.documentElement.clientWidth, height: window.innerHeight }), aim: null, at: performance.now(), open: false, went: false };
      press.current = p;
      const timer = setTimeout(() => {
        p.open = true;
        setShown({ box: p.box, aim: p.aim });
      }, OPENS);
      // the page's own Escape waits: it is this that is given up
      const escape = (e: KeyboardEvent) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        e.stopPropagation();
        release();
      };
      window.addEventListener("keydown", escape, true);
      stop.current = () => {
        clearTimeout(timer);
        window.removeEventListener("keydown", escape, true);
        stop.current = null;
      };
    },
    onMove: (x, y) => {
      const p = press.current;
      if (!p) return;
      const aim = aimAt(x, y, p.box, p.aim, columns.length, depth);
      if (sameAim(aim, p.aim)) return;
      Object.assign(p, { aim, open: true, went: true });
      setShown({ box: p.box, aim });
    },
    onEnd: () => {
      const p = release(), a = chosen(p?.aim ?? null);
      if (a) {
        setKept(slide.after(a.column, a.at, by(a.side)));
        void onSlide(a.column, a.at, by(a.side)).finally(() => setKept(null));
      }
      return !p || p.went || performance.now() - p.at >= QUICK;
    },
    onCancel: release,
    onTap: tap,
  });

  const posed = sample?.held && { box: null, aim: sample.held.side ? { off: false, high: 30, rows: depth(sample.held.side, sample.held.column), ...sample.held, side: sample.held.side } : null };
  const now = shown ?? posed ?? null, aim = now?.aim ?? null, hit = chosen(aim);
  const said = (c: number, at: number) => {
    const { unit, counts } = columns[c]!;
    // a column is as wide as "150 pcs"
    return t(unit === "bead" ? "columnBeads" : `amount_${unit}`, { n: counts[at]! });
  };
  const first = (c: number) => (columns[c]!.unit === "skein" ? t("step_skein") : columns[c]!.unit === "pack" ? t("step_pack") : said(c, 0));
  const vm = (side: Side): ColumnsSide => {
    const c = aim?.column ?? 0, on = (column: number, at: number) => hit?.column === column && hit.at === at;
    return {
      side, off: !!aim?.off, start: now?.box ? lineStart(now.box, side) : 24,
      cells: columns.map((_, i) => ({ label: first(i), look: !depth(side, i) ? "none" : on(i, 0) ? "hit" : aim && aim.at > 0 && c !== i ? "dim" : null })),
      further: aim && aim.rows > 1 ? { left: SIGN + c * COLUMN, high: aim.high, cells: columns[c]!.counts.slice(1, aim.rows).map((n, i) => (on(c, i + 1) ? { label: said(c, i + 1), look: "hit" } : { label: formatNumber(n, locale), look: null })) } : null,
    };
  };
  const held: HeldAmount = { to: hit ? slide.after(hit.column, hit.at, by(hit.side)) : kept ?? amount, lit: !!now && !aim?.off, held: !!now };
  const one = t(kind === "gram" ? "step_grams5" : kind === "bead" ? "step_pack" : "step_skein");
  return {
    ...held, handlers, hint: `${t("knobAdd", { one })} ${t("knobColumns")}`,
    /** Null: nothing is held. Without `box`: in its place on the parts' page. */
    float: now ? { box: now.box, width: slideWidth(columns.length), over: now.box ? now.box.centre - now.box.left : overButton(columns.length), sides: aim ? [vm(aim.side)] : [vm("up"), vm("down")] } : null,
  };
}
