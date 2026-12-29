"use client";

import { Component, createRef, type ReactNode } from "react";
import { focusables } from "./focusables";
import { follow, partsOf } from "./ground";
import { calm, CALM, DUR, EASE, play, underWay, WAY } from "./motion";
import { placeOf, still, type Place } from "./still";

const foldOf = (root: Element, key: string) => root.querySelector<HTMLElement>(`[data-hand="${CSS.escape(key)}"]`);
/** What scrolls it: a box of its own, or the page. */
const scrollerOf = (el: Element): Element => {
  for (let p: Element | null = el; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p !== document.body && p !== document.documentElement) return p;
  return document.scrollingElement!;
};
/** What a row's own look adds round it: it comes with the fold, in the same time. */
const edges = (row: Element) => {
  const { marginTop, marginBottom, paddingTop } = getComputedStyle(row);
  return { marginTop, marginBottom, paddingTop };
};
/** Where a row begins, its margin with it. */
const startOf = (row: Element) => row.getBoundingClientRect().top - parseFloat(getComputedStyle(row).marginTop);

interface Going { key: string; row: HTMLElement; el: HTMLElement; place: Place | null; height: number; edges: Keyframe }
interface Was {
  closing: Going[];
  opening: { key: string; row: HTMLElement; start: number; edges: Keyframe }[];
  /** What was pressed, if it is in the list, and where it stood; `row`: it is a row's own line, not something in its card. */
  pressed: { el: Element; row: boolean; at: number } | null;
  /** Where the buttons of the card that closes are. */
  keep: number | null;
  focused: boolean;
}

/**
 * A list one goes through, a card at a time (the motion set's "Hand over"): one folds and the next unfolds where it stands, in one time
 * and on one curve, so what is under them stays; the list scrolls just enough for the same buttons to be under the pointer again.
 * Each row holds its fold, `data-hand` with a name, and in it what is open or nothing; `open`: the names of those open (a card, a
 * note in it). The buttons that go from card to card stand in `data-keep`; the focus goes along with them. Picked elsewhere (on a
 * chart): the list goes to it. Never a height held round it (`useGrowing`) while it moves.
 */
export class HandOver extends Component<{ open: readonly string[]; className?: string; testId?: string; children: ReactNode }> {
  root = createRef<HTMLDivElement>();
  pressed: Element | null = null;
  runs: Animation[] = [];
  stills: HTMLElement[] = [];
  frame = 0;
  /** Where the buttons are on their way to: pressed again before they are there, the next ones go to the same place. */
  aim: number | null = null;

  getSnapshotBeforeUpdate(prev: HandOver["props"]): Was | null {
    const root = this.root.current, now = this.props.open, before = prev.open;
    if (!root || (now.length === before.length && now.every((k, i) => k === before[i]))) return null;
    const outer = (keys: string[]) => {
      const folds = keys.flatMap((key) => foldOf(root, key) ?? []);
      return keys.flatMap((key) => {
        const fold = foldOf(root, key);
        return fold && !folds.some((f) => f !== fold && f.contains(fold)) ? [{ key, fold, row: fold.parentElement! }] : [];
      });
    };
    const closing = outer(before.filter((k) => !now.includes(k))).flatMap(({ key, fold, row }): Going[] => {
      const el = fold.querySelector<HTMLElement>(":scope > :not([data-still])");
      return el ? [{ key, row, el, place: placeOf(el), height: fold.getBoundingClientRect().height, edges: edges(row) }] : [];
    });
    const keep = closing.map((c) => c.el.querySelector("[data-keep]")).find(Boolean), press = this.pressed;
    return {
      closing,
      opening: outer(now.filter((k) => !before.includes(k))).map(({ key, row }) => ({ key, row, start: startOf(row), edges: edges(row) })),
      pressed: press?.isConnected ? { el: press, row: !press.closest("[data-hand]"), at: press.getBoundingClientRect().top } : null,
      keep: keep ? (this.frame && this.aim !== null ? this.aim : keep.getBoundingClientRect().top) : null,
      focused: closing.some((c) => c.el.contains(document.activeElement)),
    };
  }

  componentDidUpdate(_: HandOver["props"], __: unknown, was: Was | null) {
    const root = this.root.current;
    if (!was || !root) return;
    this.pressed = null;
    this.rest();
    // the row picked: there now, though its fold may only have come with it
    const next = was.opening[0], fold = next && foldOf(root, next.key), row = next?.row;
    const box = scrollerOf(root), page = box === document.scrollingElement;
    const seen = page ? { top: 0, height: window.innerHeight } : box.getBoundingClientRect(), pad = getComputedStyle(box);
    const from = seen.top + (parseFloat(pad.scrollPaddingTop) || 0), till = seen.top + seen.height - (parseFloat(pad.scrollPaddingBottom) || 0);
    // everything stands where it will in the end: how far the list has to go
    let by = 0;
    const held = was.pressed?.el.isConnected ? was.pressed : null, buttons = fold?.querySelector<HTMLElement>("[data-keep]");
    if (row) {
      const r = row.getBoundingClientRect();
      // a row pressed stays where it is; so does what was pressed in the card; the same buttons come under the pointer
      if (held) by = held.row ? startOf(row) - next.start : held.el.getBoundingClientRect().top - held.at;
      else if (buttons && was.keep !== null) by = buttons.getBoundingClientRect().top - was.keep;
      else if (r.top < from || r.bottom > till) by = r.top - from - (till - from) / 3;
      // the whole card in view, its beginning first
      const top = r.top - by, bottom = r.bottom - by;
      if (bottom > till) by += Math.min(bottom - till, top - from);
      else if (top < from) by += top - from;
    }
    const start = box.scrollTop, end = Math.max(0, Math.min(box.scrollHeight - box.clientHeight, start + by));
    if (was.focused) (buttons ? focusables(buttons)[0] : was.closing[0]?.row.querySelector<HTMLElement>("button"))?.focus({ preventScroll: true });
    if (calm()) {
      box.scrollTop = end;
      if (fold) play(fold, [{ opacity: 0 }, {}], CALM.in, { easing: "linear" });
      return;
    }
    const to = row ? row.getBoundingClientRect().top - (end - start) : 0, before = next ? next.start + parseFloat(String(next.edges.marginTop)) : 0;
    this.aim = buttons ? buttons.getBoundingClientRect().top - (end - start) : null;
    // one time and one curve for all of it
    const cut = { overflow: "clip", minHeight: "0px" }, at = (h: number) => ({ height: `${h}px`, ...cut });
    const ways: [HTMLElement, Keyframe[]][] = [];
    for (const o of was.opening) {
      const f = foldOf(root, o.key);
      if (!f) continue;
      ways.push([f, [at(0), at(f.getBoundingClientRect().height)]], [o.row, [o.edges, edges(o.row)]]);
    }
    for (const c of was.closing) {
      const f = foldOf(root, c.key);
      if (!f) continue;
      ways.push([f, [at(c.height), at(0)]], [c.row, [c.edges, edges(c.row)]]);
      if (c.place && still(c.el, c.place)) this.stills.push(c.el);
    }
    this.runs = ways.map(([el, frames]) => play(el, frames, DUR.slow, { easing: EASE.out }));
    for (const el of this.stills) play(el, [{}, { opacity: 0 }], DUR.base * 0.7, { easing: "linear", fill: "forwards" });
    if (fold?.firstElementChild) follow(partsOf(fold.firstElementChild), `translateY(${-0.8 * WAY.part}px)`, DUR.base);
    if (!row) return void this.runs[0]?.finished.then(this.rest, () => {});
    // the list goes with the folds: by the same clock, so the one picked goes one straight way
    const first = this.runs[0]!;
    const step = () => {
      const along = first.effect!.getComputedTiming().progress ?? 1;
      box.scrollTop += row.getBoundingClientRect().top - (before + (to - before) * along);
      if (underWay(first)) this.frame = requestAnimationFrame(step);
      else {
        box.scrollTop = end;
        this.rest();
      }
    };
    step();
  }

  componentWillUnmount() {
    this.rest();
  }

  /** What is still under way is where it goes. */
  rest = () => {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.runs.forEach((r) => r.cancel());
    this.stills.forEach((el) => el.remove());
    this.runs = [];
    this.stills = [];
  };

  render() {
    const { className, testId, children } = this.props;
    return <div ref={this.root} className={className} data-testid={testId} onClickCapture={(e) => void (this.pressed = (e.target as Element).closest("button, a, input, label") ?? (e.target as Element))}>{children}</div>;
  }
}
