"use client";

import { useLayoutEffect, useRef } from "react";
import { calm, DUR, play, underWay, WAY } from "./motion";
import { typing } from "./press";
import { cx } from "./cx";
import s from "./roll.module.css";

/**
 * A number that changes where it stands ("3 400"): only the digits that change go, each along its own reel, up when there is more
 * and down when there is less, the last one first. At rest it is plain text.
 */
export function Roll({ text: given, className, testId }: { text: string | number; className?: string; testId?: string }) {
  const text = String(given), box = useRef<HTMLSpanElement>(null), last = useRef(text);
  useLayoutEffect(() => {
    const was = last.current;
    last.current = text;
    if (was === text || calm() || typing()) return;
    const digits = [...(box.current?.children ?? [])] as HTMLElement[];
    let n = 0;
    // counted from the end: the ones stay the ones when a number gets longer
    for (let i = 0; i < text.length; i++) {
      const el = digits[digits.length - 1 - i]!, now = text[text.length - 1 - i]!, before = was[was.length - 1 - i];
      if (!/\d/.test(now)) continue;
      const delay = Math.min(n++, 4) * WAY.step;
      if (now === before) continue;
      if (before === undefined || !/\d/.test(before)) {
        play(el, [{ opacity: 0 }, {}], DUR.base, { delay });
        continue;
      }
      el.classList.add(s.turning!);
      const line = el.offsetHeight, reel = getComputedStyle(el, "::before"), going = el.getAnimations({ subtree: true }).filter(underWay);
      // changed again halfway: on from the digit it is at
      const from = going.length ? new DOMMatrix(reel.transform).m42 : -Number(before) * line;
      going.forEach((a) => a.cancel());
      const ms = DUR.slow * 1.3, seen = { visibility: "visible" };
      play(el, [{ clipPath: "inset(0)" }, { clipPath: "inset(0)" }], ms, { delay });
      play(el.firstElementChild!, [{ visibility: "hidden" }, { visibility: "hidden" }], ms, { delay });
      const turn = play(el, [{ ...seen, transform: `translateY(${from}px)` }, { ...seen, transform: `translateY(${-Number(now) * line}px)` }], ms, { delay, pseudoElement: "::before" });
      // turned on again meanwhile: that turn ends it
      turn.finished.then(() => el.classList.remove(s.turning!), () => {});
    }
  }, [text]);
  return (
    <span ref={box} className={cx(s.roll, className)} data-testid={testId}>
      {[...text].map((c, i) => (
        // keyed by its place in the number, counted from its end
        <span key={text.length - i} className={/\d/.test(c) ? s.digit : undefined}><span>{c}</span></span>
      ))}
    </span>
  );
}
