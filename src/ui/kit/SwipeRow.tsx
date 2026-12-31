"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { cx } from "./cx";
import { useDevice } from "./device";
import { buzz, resist, settle, useDrag } from "./gesture";
import { Icon } from "./Icon";
import { MenuSheet, type MenuItem } from "./Menu";
import { calm, DUR } from "./motion";
import s from "./swipeRow.module.css";

/** One action's width, px (.act). */
const ACT = 92;

/** An action of the row's menu under the row: its `id` there, and a word short enough for 92 px ("Pause"). */
export interface SwipeAct { id: string; label: string }

/** The row that is open: one at a time. */
let shutOpen: (() => void) | null = null;

/**
 * A row that is pulled sideways on touch: right, its one action (all the way: done at once; a little: its button is seen);
 * left, up to three, the last of them `more`. Held, it opens its menu as a sheet. All of it is in the row's ⋯ too: the actions
 * are taken from the same `items` by `id`, and one that isn't there now (a finished project can't be paused) isn't under the
 * row either. On a laptop there is only the row.
 */
export function SwipeRow({ of, items, top, start, end = [], more, children, className, testId, menuTestId }: {
  /** The thing's own name: the title of its sheet. */
  of: string;
  /** The items of its ⋯. */
  items: MenuItem[];
  /** In its sheet, over the items: what is good to know about it. */
  top?: ReactNode;
  start?: SwipeAct;
  end?: readonly SwipeAct[];
  /** The word under ⋯: the rest of the menu. */
  more: string;
  children: ReactNode;
  /** Layout only. */
  className?: string;
  testId?: string;
  menuTestId?: string;
}) {
  const touch = useDevice() !== "laptop";
  const [menu, setMenu] = useState(false);
  const box = useRef<HTMLDivElement>(null), front = useRef<HTMLDivElement>(null);
  /** Where it rests: 0, or open by the width of its buttons. */
  const rest = useRef(0);
  const settled = useRef<ReturnType<typeof setTimeout>>(undefined);
  const action = (id: string) => items.find((i) => typeof i === "object" && "label" in i && i.id === id && !i.disabled) as Extract<MenuItem, { label: string }> | undefined;
  const known = (a: SwipeAct) => ({ ...a, item: action(a.id) });
  const first = start && known(start);
  const left = first?.item ? [first] : [], right = end.map(known).filter((a) => a.item);
  const ways = { start: left.length * ACT, end: items.length ? (right.length + 1) * ACT : 0 };

  const place = (x: number, moving: boolean) => {
    const el = front.current, room = box.current;
    if (!el || !room) return;
    clearTimeout(settled.current);
    el.style.transition = moving ? "none" : "";
    el.style.transform = x ? `translateX(${x}px)` : "";
    if (x) room.dataset.side = x > 0 ? "start" : "end";
    // what is under it is there till it has closed
    else settled.current = setTimeout(() => delete room.dataset.side, calm() ? 0 : DUR.base);
  };
  /** Takes away what waits for a press elsewhere. */
  const quiet = useRef<(() => void) | null>(null);
  const goTo = (x: number) => {
    if (x && !rest.current) {
      shutOpen?.();
      const shut = () => goTo(0);
      const outside = (e: Event) => !box.current?.contains(e.target as Node) && shut();
      document.addEventListener("pointerdown", outside, true);
      document.addEventListener("scroll", shut, true);
      shutOpen = shut;
      quiet.current = () => {
        document.removeEventListener("pointerdown", outside, true);
        document.removeEventListener("scroll", shut, true);
        if (shutOpen === shut) shutOpen = null;
        quiet.current = null;
      };
    } else if (!x) quiet.current?.();
    rest.current = x;
    place(x, false);
  };
  useEffect(() => () => {
    quiet.current?.();
    clearTimeout(settled.current);
  }, []);
  const run = (a: { item?: { onClick?: () => void } }) => {
    goTo(0);
    a.item?.onClick?.();
  };
  const drag = useDrag("x", {
    onMove: (d) => {
      const x = rest.current + d;
      // to the right it goes with the finger all the way; past its buttons, or where there are none, it holds back
      const far = x > 0 ? (ways.start ? x : resist(x, 24)) : -Math.min(-x, ways.end) - resist(-x - ways.end, 24);
      place(far, true);
    },
    onEnd: (d, velocity) => {
      const to = velocity === null ? "shut" : settle(rest.current + d, velocity, { width: box.current?.offsetWidth ?? 0, ...ways });
      if (to !== "run") return goTo(to === "shut" ? 0 : to === "start" ? ways.start : -ways.end);
      buzz();
      run(left[0]!);
    },
    onHold: items.length ? () => {
      goTo(0);
      setMenu(true);
    } : undefined,
  });
  if (!touch) return className || testId ? <div className={className} data-testid={testId}>{children}</div> : children;
  const button = (key: string, icon: ReactNode, label: string, onClick: () => void) => (
    <button key={key} type="button" className={s.act} tabIndex={-1} onClick={onClick} data-act={key}>{icon}<span>{label}</span></button>
  );
  const under = (a: (typeof right)[number]) => button(a.id, a.item!.icon && <Icon name={a.item!.icon} />, a.label, () => run(a));
  return (
    <div ref={box} className={cx(s.row, className)} data-testid={testId}>
      {/* for a hand only: a screen reader has the ⋯ */}
      <div className={cx(s.under, s.start)} aria-hidden>{left.map(under)}</div>
      <div className={cx(s.under, s.end)} aria-hidden>
        {right.map(under)}
        {items.length > 0 && button("more", <Icon name="dots" />, more, () => {
          goTo(0);
          setMenu(true);
        })}
      </div>
      <div ref={front} className={s.front} {...drag} onClickCapture={(e: MouseEvent) => {
        drag.onClickCapture(e);
        if (e.isPropagationStopped() || !rest.current) return;
        // open, a tap on it only closes it
        e.preventDefault();
        e.stopPropagation();
        goTo(0);
      }}>{children}</div>
      {menu && <MenuSheet title={of} top={top} items={items} onDone={() => setMenu(false)} testId={menuTestId} />}
    </div>
  );
}
