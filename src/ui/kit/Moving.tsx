"use client";

import { Component, createRef, type ReactNode } from "react";
import { calm, CALM, DUR, EASE, play, snapFor, WAY, type Box } from "./motion";
import { typing } from "./press";
import { placeOf, still, type Place } from "./still";

interface Seen { el: HTMLElement; box: DOMRect; place: Place | null }
/** What stood where, by its name (`data-move`). */
type Look = Map<string, Seen>;

const seen = (b: Box) => b.width > 0 && b.top + b.height > 0 && b.left + b.width > 0 && b.top < window.innerHeight && b.left < window.innerWidth;
/** In a fold that is closed: it stands for its line. */
const lineOf = (el: HTMLElement) => {
  const fold = el.closest("[inert][id]");
  return fold && !el.closest("[data-still]") ? document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(fold.id)}"]`) : null;
};

/** Everything named in `root`, where it is seen now (halfway too). */
export function lookAt(root: HTMLElement): Look {
  const look: Look = new Map();
  for (const el of root.querySelectorAll<HTMLElement>("[data-move]")) {
    if (!el.offsetWidth) continue;
    const line = lineOf(el);
    look.set(el.dataset.move!, { el, box: (line ?? el).getBoundingClientRect(), place: placeOf(el) });
  }
  return look;
}

/** The names that keep their order among themselves, as many as can be: the others have passed them. */
export function keepOrder(before: readonly string[], now: readonly string[]): Set<string> {
  const at = new Map(before.map((k, i) => [k, i])), list = now.filter((k) => at.has(k));
  const tails: number[] = [], prev: number[] = [];
  list.forEach((k, i) => {
    let lo = 0, hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (at.get(list[tails[mid]!]!)! < at.get(k)!) lo = mid + 1;
      else hi = mid;
    }
    prev[i] = lo ? tails[lo - 1]! : -1;
    tails[lo] = i;
  });
  const kept = new Set<string>();
  for (let i = tails.length ? tails[tails.length - 1]! : -1; i >= 0; i = prev[i]!) kept.add(list[i]!);
  return kept;
}

/** The ways under way, to end them before what is new is measured. */
const running = new WeakMap<Element, Animation[]>();
function run(el: HTMLElement, frames: Keyframe[], ms: number, o?: KeyframeAnimationOptions) {
  running.set(el, [...(running.get(el) ?? []), play(el, frames, ms, o)]);
}
function rest(el: Element) {
  running.get(el)?.forEach((a) => a.cancel());
  running.delete(el);
}

/** More of them at once: they are simply there (a list that has come). */
const MANY = 12;
/** Tops closer than this are one line, px. */
const ONE_LINE = 32;
/** On a ground of its own while it goes over the others: never two texts on each other. */
const LIFTED: Keyframe = { position: "relative", zIndex: 5, backgroundColor: "var(--float)", borderRadius: "12px" };

/**
 * Everything goes from where it was to where it is: one after another, a little too far and back; the one that passes others goes
 * first, over them. A new one comes from the left, its sample grows; one that is gone leaves to the right and the rest close up
 * when it is nearly gone. In or out of a folded group: from its line, to its line. `only` stay: the ones that stay; what
 * comes and goes has its own way (toasts) — words: a row of words (the pages of the bar), a new one comes when there is room.
 */
export function moveFrom(was: Look, root: HTMLElement, only?: "stay" | "words") {
  for (const el of root.querySelectorAll("[data-move], [data-move] > :first-child")) rest(el);
  const now = lookAt(root);
  if (calm()) {
    for (const [k, n] of now) if (seen(n.box) && !was.has(k) && only !== "stay") run(n.el, [{ opacity: 0 }, {}], CALM.in, { easing: "linear" });
    return;
  }
  const gone = only === "stay" ? [] : [...was].filter(([k, w]) => !now.has(k) && seen(w.box));
  const fresh = [...now].filter(([k, n]) => !was.has(k) && seen(n.box));
  for (const [, w] of gone) leave(w, root, only === "words");
  const kept = keepOrder([...was.keys()], [...now.keys()]), after = gone.length && only !== "words" ? DUR.out * 0.5 : 0;
  // what stands in one line (a group's name and its first row) goes as one
  let turn = -1, line = NaN;
  const turnOf = (top: number) => {
    if (!(Math.abs(top - line) < ONE_LINE)) turn++;
    line = top;
    return turn;
  };
  for (const [k, n] of now) {
    const w = was.get(k);
    if (!w) continue;
    const closed = lineOf(n.el);
    if (closed) {
      // its group is folded: it goes to the line, whose number goes up
      if (!lineOf(w.el) && seen(w.box)) toLine(n.el, w, n.box);
      continue;
    }
    const dx = w.box.left - n.box.left, dy = w.box.top - n.box.top;
    if (Math.abs(dx) < 0.6 && Math.abs(dy) < 0.6) continue;
    const here = seen(n.box), there = seen(w.box);
    if (!here && !there) continue;
    if (!there || Math.abs(dy) > window.innerHeight * 0.9) {
      run(n.el, [{ opacity: 0 }, {}], DUR.base);
      continue;
    }
    const passes = only !== "words" && !kept.has(k), delay = after + (passes || only === "words" ? 0 : Math.min(turnOf(w.box.top) * WAY.step, 200));
    run(n.el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0px, 0px)" }], DUR.slow, { delay, easing: snapFor(Math.hypot(dx, dy)) });
    if (passes) {
      const flat = "0 0 0 0 transparent", up = "var(--shadow-float)";
      run(n.el, [{ ...LIFTED, boxShadow: flat }, { ...LIFTED, boxShadow: up, offset: 0.18 }, { ...LIFTED, boxShadow: up, offset: 0.62 }, { ...LIFTED, boxShadow: flat }], DUR.slow, { delay, easing: "linear" });
      // over the other groups too, whatever is under way in its own
      let group: HTMLElement | null = n.el;
      while (group && group.parentElement !== root) group = group.parentElement;
      if (group && group !== n.el) play(group, [{ position: "relative", zIndex: 5 }, { position: "relative", zIndex: 5 }], DUR.slow, { delay });
    }
  }
  if (only === "stay" || fresh.length > MANY) return;
  for (const [, n] of fresh) {
    if (only === "words") {
      // the word only: the line under it is already on its way there
      run((n.el.firstElementChild ?? n.el) as HTMLElement, [{ opacity: 0, transform: `translateX(${WAY.part}px)` }, {}], DUR.base, { delay: DUR.slow * 0.5 });
      continue;
    }
    const delay = DUR.out * 0.6;
    run(n.el, [{ opacity: 0, transform: `translateX(${-2 * WAY.part}px)` }, {}], DUR.slow, { delay });
    const sample = n.el.querySelector("[data-sample], svg, img");
    if (sample) play(sample, [{ transform: `scale(${WAY.sign})` }, {}], DUR.slow, { delay, easing: EASE.snap });
  }
}

/** A row that is no longer there. */
function leave({ el, box, place }: Seen, root: HTMLElement, words: boolean) {
  // only hidden (the bar's pages of the other role): a copy of it
  const own = el.isConnected ? (el.cloneNode(true) as HTMLElement) : el;
  if (el.isConnected && getComputedStyle(el).display === "none") own.style.setProperty("display", "block", "important");
  // its whole group is gone with it: the picture stands in the list
  if (place && !(place.parent.isConnected && place.parent.getClientRects().length)) place = { ...place, parent: root, next: null };
  if (!place || el.tagName === "TR" || !still(own, place, box)) return;
  const end = () => own.remove();
  // the line has gone on from it
  if (words) play(own, [{ opacity: 0 }, { opacity: 0 }], DUR.out, { pseudoElement: "::after", fill: "forwards" });
  // a word is gone before the next one gets there
  play(own, [{}, { opacity: 0, ...(!words && { transform: `translateX(${2 * WAY.part}px)` }) }], words ? DUR.out * 0.35 : DUR.out, { easing: "cubic-bezier(0.2, 0.6, 0.4, 1)", fill: "forwards" }).finished.then(end, end);
}

/** A row whose new place is in a folded group: a picture of it goes to the group's line (`line`: where that comes to stand). */
function toLine(now: HTMLElement, was: Seen, line: DOMRect) {
  const picture = was.el.isConnected ? (now.cloneNode(true) as HTMLElement) : was.el, place = was.place;
  if (!place || picture.tagName === "TR" || !still(picture, place, was.box)) return;
  // to its upper edge: its words are not under the picture's
  const y = line.top - (was.box.top + was.box.height / 2), end = () => picture.remove();
  play(picture, [{ ...LIFTED, position: "absolute", boxShadow: "var(--shadow-float)" }, { ...LIFTED, position: "absolute", opacity: 1, offset: 0.8 }, { ...LIFTED, position: "absolute", opacity: 0, transform: `translateY(${y}px) scale(0.96, 0.4)` }], DUR.slow, { easing: EASE["in-out"], fill: "forwards" }).finished.then(end, end);
}

/**
 * A list whose rows go to their new places when they change: put it round all the groups a row can go between; each thing that
 * moves (a row, a group's line, what stands under them) has `data-move` with a name of its own. `by`: what names the state of the
 * list (its keys in order). `view`: what is looked at (a filter, the order, a search): another view is simply there, and so
 * is all while something is typed.
 */
export class Moving extends Component<{ by: string; view?: string; only?: "stay" | "words"; className?: string; testId?: string; children: ReactNode }> {
  root = createRef<HTMLDivElement>();

  getSnapshotBeforeUpdate(prev: Moving["props"]): Look | null {
    return prev.by !== this.props.by && prev.view === this.props.view && !typing() && this.root.current ? lookAt(this.root.current) : null;
  }

  componentDidUpdate(_: Moving["props"], __: unknown, was: Look | null) {
    if (was && this.root.current) moveFrom(was, this.root.current, this.props.only);
  }

  render() {
    const { className, testId, children } = this.props;
    // no box of its own unless it is given a look: the list's own layout stays
    return <div ref={this.root} className={className} style={className ? undefined : { display: "contents" }} data-testid={testId}>{children}</div>;
  }
}
