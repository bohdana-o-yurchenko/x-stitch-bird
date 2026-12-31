"use client";

import { useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { amountLanes, type Amount } from "@/core/stash/amount";
import { useSlide } from "../kit";
import type { AmountKnobProps, HeldAmount } from "./amountKnobProps";

export type Lane = "whole" | "part";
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

export interface LaneVM {
  lane: Lane;
  word: string;
  cells: { label: string; look: "hit" | "now" | null }[];
  style?: CSSProperties;
}

/** Touch: the amount held and slid — up is so many skeins exactly, down the metres of the open one, "…" types it. */
export function useAmountLanes({ kind, amount, pack, onSet, sample }: AmountKnobProps, type: () => void, tap: () => void) {
  const t = useTranslations("stash");
  const lanes = useRef<Partial<Record<Lane, HTMLDivElement | null>>>({});
  const [held, setHeld] = useState<Held | null>(null);
  const offers = amountLanes(kind, pack);
  /** "…" ends the wholes: any other amount is typed. */
  const cells: Record<Lane, readonly (number | null)[]> = { whole: [...offers.whole, null], part: offers.part };
  const shown = held ?? sample?.lane, lane = shown?.lane ?? null, slid = shown?.lane ? cells[shown.lane][shown.at] : undefined;
  const to: Amount = typeof slid !== "number" ? amount : lane === "whole" ? { whole: slid, part: 0 } : { whole: amount.whole, part: slid };

  const handlers = useSlide({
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
      } else type();
      return true;
    },
    onCancel: () => setHeld(null),
    onTap: tap,
  });

  const vm = (l: Lane, word: string): LaneVM => ({
    lane: l, word,
    cells: cells[l].map((x, i) => ({ label: x === null ? "…" : x === 0.5 ? "½" : String(x), look: lane === l && shown?.at === i ? "hit" : x !== null && x === amount[l] && (l === "whole" || !!x) ? "now" : null })),
    style: held ? { position: "fixed", right: held.right, top: l === "whole" ? Math.max(4, held.middle - held.high / 2 - 58) : Math.min(window.innerHeight - 56, held.middle + held.high / 2 + 6), "--cell": `${held.cell}px` } as CSSProperties : undefined,
  });
  const up = t(`lane_whole_${kind}`), down = t(kind === "thread" ? "lane_part_thread" : "lane_part_bead");
  const now: HeldAmount = { to, lit: !!shown, held: !!shown };
  return {
    ...now, handlers, hint: cells.part.length ? t("knobSlide", { up, down }) : t("knobSlideUp", { up }),
    /** Null: nothing is held. `fixed`: by the button, over the page; else in its place on the parts' page. */
    float: shown ? { fixed: !!held, lanes: [vm("whole", up), ...(cells.part.length ? [vm("part", down)] : [])], boxOf: (l: Lane) => (el: HTMLDivElement | null) => void (lanes.current[l] = el) } : null,
  };
}
