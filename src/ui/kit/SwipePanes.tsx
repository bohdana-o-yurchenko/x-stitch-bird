"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "./cx";
import { useDevice } from "./device";
import { calm } from "./motion";
import { Step } from "./Step";
import { Tabs, type TabOption } from "./Tabs";
import s from "./swipePanes.module.css";

export interface Pane<T> extends Pick<TabOption<T>, "value" | "testId"> {
  label: string;
  content: ReactNode;
}

/**
 * The tabs of a page and what is under them. On touch the next one is also a swipe away: they stand side by side in a strip the
 * browser itself scrolls, one at a time, so a row in them that is pulled sideways (`SwipeRow`) keeps the finger. The page
 * scrolls, not a pane: it is as high as the current one. A pane is drawn when it is first seen, and stays. On a laptop: the
 * tabs and the current one, which comes from its side.
 */
export function SwipePanes<T extends string>({ panes, value, onChange, label, className, testId }: {
  panes: readonly Pane<T>[];
  value: T;
  onChange: (value: T) => void;
  /** What the tabs are of, for screen readers. */
  label: string;
  /** Layout only. */
  className?: string;
  testId?: string;
}) {
  const touch = useDevice() !== "laptop";
  const strip = useRef<HTMLDivElement>(null);
  const at = Math.max(0, panes.findIndex((p) => p.value === value));
  const [seen, setSeen] = useState<readonly T[]>([value]);
  if (!seen.includes(value)) setSeen([...seen, value]);
  const latest = useRef({ panes, value, onChange, at });
  useEffect(() => {
    latest.current = { panes, value, onChange, at };
  });
  // a tab was pressed: the strip goes there. It opens in its place
  const placed = useRef(false);
  useLayoutEffect(() => {
    const el = strip.current;
    if (!el) return void (placed.current = false);
    const left = at * el.clientWidth;
    if (Math.abs(el.scrollLeft - left) > 1) el.scrollTo({ left, behavior: placed.current && !calm() ? "smooth" : "instant" });
    placed.current = true;
  }, [at, touch]);
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const settled = () => {
      clearTimeout(timer);
      delete el.dataset.moving;
      const { panes, value, onChange } = latest.current;
      const now = el.clientWidth ? panes[Math.round(el.scrollLeft / el.clientWidth)] : undefined;
      if (now && now.value !== value) onChange(now.value);
    };
    const moving = () => {
      const { panes, at } = latest.current;
      if (el.dataset.moving === undefined && Math.abs(el.scrollLeft - at * el.clientWidth) > 1) {
        el.dataset.moving = "";
        const near = [panes[at - 1], panes[at + 1]].flatMap((p) => (p ? [p.value] : []));
        setSeen((was) => (near.every((v) => was.includes(v)) ? was : [...new Set([...was, ...near])]));
      }
      if ("onscrollend" in window) return;
      clearTimeout(timer);
      timer = setTimeout(settled, 120);
    };
    el.addEventListener("scroll", moving, { passive: true });
    el.addEventListener("scrollend", settled);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("scroll", moving);
      el.removeEventListener("scrollend", settled);
    };
  }, [touch]);
  /** From which side the open one came. */
  const [from, setFrom] = useState<{ at: number; way: 1 | -1 }>({ at, way: 1 });
  if (from.at !== at) setFrom({ at, way: at > from.at ? 1 : -1 });
  const pane = (p: Pane<T>, on: boolean) => (
    <div key={p.value} className={cx(touch && s.pane)} role="tabpanel" aria-label={p.label} data-on={on || undefined} inert={!on}>{(on || seen.includes(p.value)) && p.content}</div>
  );
  return (
    <div className={className} data-testid={testId}>
      <Tabs look="page" size={touch ? "lg" : "md"} label={label} options={panes} value={value} onChange={onChange} />
      {touch ? <div ref={strip} className={s.strip}>{panes.map((p, i) => pane(p, i === at))}</div> : panes[at] && <Step by={value} way={from.way}>{pane(panes[at], true)}</Step>}
    </div>
  );
}
