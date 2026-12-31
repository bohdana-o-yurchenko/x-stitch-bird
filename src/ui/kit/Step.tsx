"use client";

import { Component, createRef, type ReactNode } from "react";
import { cx } from "./cx";
import { follow, partsOf } from "./ground";
import { calm, CALM, DUR, play, WAY } from "./motion";
import { placeOf, still, type Place } from "./still";
import s from "./step.module.css";

/**
 * What stands here is one of several: the steps of a dialog, what a tab holds, a month. Another one (`by`) comes from the right
 * where it is later or deeper (`way` 1), from the left where it is earlier or back (-1), its lines after its head; the one before goes
 * on the other way, so the place is never empty; a higher or lower one, and the place goes to its height. `way` 0: it fades in there. `className`: its layout.
 */
export class Step extends Component<{ by: string | number; way: 1 | 0 | -1; className?: string; /** It takes the whole height of its place. */ fill?: boolean; children: ReactNode }> {
  box = createRef<HTMLDivElement>();

  getSnapshotBeforeUpdate(prev: Step["props"]): { el: HTMLElement; box: DOMRect; place: Place } | null {
    const el = this.box.current, place = prev.by !== this.props.by && el ? placeOf(el) : null;
    return place && el && { el, box: el.getBoundingClientRect(), place };
  }

  componentDidUpdate(_: Step["props"], __: unknown, was: ReturnType<Step["getSnapshotBeforeUpdate"]>) {
    const now = this.box.current, { way } = this.props;
    if (!was || !now) return;
    if (calm()) return void play(now, [{ opacity: 0 }, {}], CALM.in, { easing: "linear" });
    // what comes from the side makes no scroll bar
    if (now.parentElement) play(now.parentElement, [{ overflowX: "clip" }, { overflowX: "clip" }], DUR.slow + DUR.out, { fill: "none" });
    // (what fills a given height has it already)
    const place = now.parentElement!, to = place.getBoundingClientRect().height;
    if (Math.abs(to - was.box.height) > 1.5) play(place, [{ height: `${was.box.height}px`, minHeight: "0px", overflowY: "clip" }, { height: `${to}px`, minHeight: "0px", overflowY: "clip" }], DUR.slow);
    const waits = DUR.out * (way ? 0.3 : 0.6);
    if (still(was.el, { ...was.place, next: now }, was.box)) {
      const end = () => was.el.remove();
      play(was.el, [{}, { opacity: 0, transform: `translateX(${-way * WAY.slide * 0.5}px)` }], DUR.out, { easing: "cubic-bezier(0.2, 0.6, 0.4, 1)", fill: "forwards" }).finished.then(end, end);
    }
    play(now, [{ opacity: 0, transform: `translateX(${way * WAY.slide}px)` }, {}], way ? DUR.slow : DUR.base, { delay: waits });
    if (way) follow(partsOf(now).slice(1), `translateX(${way * 2 * WAY.part}px)`, DUR.slow);
  }

  render() {
    const { by, className, children } = this.props;
    return <div className={cx(s.step, this.props.fill && s.fill)}><div key={by} ref={this.box} className={cx(className)}>{children}</div></div>;
  }
}
