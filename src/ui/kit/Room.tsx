"use client";

import { Component, createRef, type ReactNode } from "react";
import { cx } from "./cx";
import { follow, partsOf } from "./ground";
import { calm, CALM, DUR, EASE, play, underWay, WAY } from "./motion";
import { placeOf, still, type Place } from "./still";
import s from "./room.module.css";

interface Was { el: HTMLElement | null; place: Place | null; height: number }

/**
 * A place in a column that is not always taken: a section of the side panel, a chart's settings. What comes (`open`) makes its room
 * and its lines follow; what goes gives the room back, a picture of it leaving with it. Shut, there is nothing in it: what is
 * heavy isn't kept (else a fold: `Disclosure`, `Group`). Open when the page opens: simply there. `className`: its place in the column.
 */
export class Room extends Component<{ open: boolean; className?: string; children?: ReactNode }> {
  box = createRef<HTMLDivElement>();
  going: Animation | null = null;
  leaving: HTMLElement | null = null;

  getSnapshotBeforeUpdate(prev: Room["props"]): Was | null {
    const box = this.box.current;
    if (!box || prev.open === this.props.open) return null;
    const el = prev.open ? (box.querySelector<HTMLElement>(":scope > :not([data-still])")) : null;
    return { el, place: el && placeOf(el), height: box.getBoundingClientRect().height };
  }

  componentDidUpdate(_: Room["props"], __: unknown, was: Was | null) {
    const box = this.box.current;
    if (!was || !box) return;
    if (underWay(this.going)) this.going!.cancel();
    this.leaving?.remove();
    this.leaving = null;
    if (calm()) {
      if (this.props.open) play(box, [{ opacity: 0 }, {}], CALM.in, { easing: "linear" });
      return;
    }
    // the box shrinks as far as the way asks, whatever its least height; shut, the gap before it is gone too
    const cut = { overflow: "clip", minHeight: "0px", flexShrink: 0 }, column = getComputedStyle(box.parentElement!);
    const gap = /flex|grid/.test(column.display) && box.previousElementSibling ? parseFloat(column.rowGap) || 0 : 0;
    const at = (h: number) => ({ height: `${h}px`, ...cut }), shut = (h: number) => (h ? at(h) : { ...at(0), marginTop: `${-gap}px` });
    if (this.props.open) {
      const to = box.getBoundingClientRect().height, inside = box.firstElementChild;
      this.going = play(box, [shut(was.height), at(to)], DUR.slow);
      if (inside) follow(partsOf(inside), `translateY(${-0.8 * WAY.part}px)`, DUR.base);
      return;
    }
    if (!was.el || !was.place || !still(was.el, was.place)) return;
    const el = was.el, end = () => el.remove();
    this.leaving = el;
    play(el, [{}, { opacity: 0 }], DUR.base * 0.7, { easing: "linear", fill: "forwards" });
    this.going = play(box, [at(was.height), shut(0)], DUR.base, { easing: EASE["in-out"] });
    this.going.finished.then(end, end);
  }

  componentWillUnmount() {
    this.leaving?.remove();
  }

  render() {
    const { open, className, children } = this.props;
    return <div ref={this.box} className={cx(s.room, className)}>{open && children}</div>;
  }
}
