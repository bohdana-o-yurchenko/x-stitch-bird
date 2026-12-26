"use client";

import { Fragment, useLayoutEffect, useRef, type ReactNode } from "react";
import type { Pose } from "./poses";
import s from "./parts.module.css";

/** The boards' names of the states that need a hand: how they are posed. */
const POSED: Record<string, Pose[]> = { Hover: ["hover"], Focus: ["focus"], Pressed: ["hover", "press"] };

/**
 * What is inside, held in a state (./poses). `on`: which element of it, when it isn't the outermost one. The mouse is
 * also over everything around what it points at, so those are hovered too.
 */
export function Posed({ as, on, className, children }: { as: readonly Pose[]; on?: string; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = box.current!;
    for (const el of root.querySelectorAll("[data-pose]")) el.removeAttribute("data-pose");
    const target = on ? root.querySelector(on) : root.firstElementChild;
    if (!target || !as.length) return;
    target.setAttribute("data-pose", as.join(" "));
    if (as.includes("hover")) for (let el = target.parentElement; el && el !== root; el = el.parentElement) el.setAttribute("data-pose", "hover");
  });
  return <div ref={box} className={className}>{children}</div>;
}

export interface StateRow<S extends string> {
  name: string;
  /** The part in this state; nothing when the board has no such one. */
  draw: (state: S) => ReactNode;
  /** Which element takes the state, when it isn't the outermost one. */
  on?: string | ((state: S) => string);
}

/** Many small things in columns of 40. */
export const SignGrid = ({ children }: { children: ReactNode }) => <div className={s.signs}>{children}</div>;

/** Things without states, each under its name, as on the boards "every state" of the parts that can't be pressed. */
export function SampleBoard({ items }: { items: readonly { name: string; draw: ReactNode; /** As wide as this, for a part that fills its place. */ width?: number }[] }) {
  return (
    <div className={s.samples}>
      {items.map((x) => (
        <div key={x.name} className={s.sample} data-state={x.name}>
          <span className={s.head}>{x.name}</span>
          <div style={{ width: x.width }}>{x.draw}</div>
        </div>
      ))}
    </div>
  );
}

/** A part's board: a row for each kind, a column for each state ("Hover", "Focus" and "Pressed" are posed). On touch the names stand over the things. */
export function StateBoard<S extends string>({ states, rows }: { states: readonly S[]; rows: readonly StateRow<S>[] }) {
  return (
    <div className={s.board} style={{ "--states": states.length } as React.CSSProperties}>
      <span className={s.corner} />
      {states.map((state) => <span key={state} className={s.head}>{state}</span>)}
      {rows.map((row) => (
        <Fragment key={row.name}>
          <span className={s.name}>{row.name}</span>
          {states.map((state) => {
            const part = row.draw(state);
            return (
              <div key={state} className={s.cell} data-state={`${row.name} · ${state}`}>
                {part && <span className={s.over}>{state}</span>}
                {part && <Posed as={POSED[state] ?? []} on={typeof row.on === "function" ? row.on(state) : row.on}>{part}</Posed>}
              </div>
            );
          })}
        </Fragment>
      ))}
    </div>
  );
}
