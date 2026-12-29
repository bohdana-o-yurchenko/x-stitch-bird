"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { comeIn, goOut, outMs, partsOf, poseOf, takesBack } from "./ground";
import { calm, CALM, DUR, EASE, play, WAY, type Box } from "./motion";
import { pressed, type Press } from "./press";
import { placeOf, still } from "./still";

/*
 * A dialog comes out of the button that opened it, on a slight curve — sideways first, up or down after it — as an empty
 * sheet, and unpacks: its head with the sign, its content, its buttons. Closed, it packs again and flies the same curve
 * back; the button gives as it takes it. A key opened it, or it takes another dialog's place: it rises. Its button is gone (a
 * menu's line, a deleted row): it leaves as one that rose. On touch: a sheet.
 */

const LATER = "cubic-bezier(0.45, 0.35, 0.25, 1)", BACK = "cubic-bezier(0.5, 0, 0.3, 1)", BACK_LATER = "cubic-bezier(0.7, 0, 0.5, 1)";
/** The way back, ms. */
const HOME_MS = Math.round(DUR.out * 1.75);

/** From the middle of `box` to the middle of `button`, and how small it is there. */
export function wayTo(box: Box, button: Box) {
  return {
    x: button.left + button.width / 2 - (box.left + box.width / 2),
    y: button.top + button.height / 2 - (box.top + box.height / 2),
    scale: Math.max(0.12, Math.min(0.5, button.width / (box.width || 1))),
  };
}

function flyOut(box: HTMLElement, from: Box) {
  const { x, y, scale } = wayTo(box.getBoundingClientRect(), from), add = { composite: "add" as const };
  partsOf(box).slice(0, 7).forEach((p, i) => play(p, [{ opacity: 0, transform: `translateY(${WAY.part}px)` }, {}], DUR.slow * 0.75, { delay: DUR.slow * 0.24 + i * WAY.step }));
  const sign = box.querySelector("[data-sign]");
  if (sign) play(sign, [{ transform: `scale(${WAY.sign})` }, {}], DUR.slow * 0.9, { delay: DUR.slow * 0.3, easing: EASE.snap });
  play(box, [{ transform: `translateX(${x}px)` }, { transform: "translateX(0px)" }], DUR.slow, add);
  play(box, [{ transform: `translateY(${y}px)` }, { transform: "translateY(0px)" }], DUR.slow, { ...add, easing: LATER });
  play(box, [{ transform: `scale(${scale})` }, { transform: "scale(1)" }], DUR.slow, add);
  play(box, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1 }], DUR.slow, { easing: "linear" });
}

function flyBack(box: HTMLElement, at: Keyframe, full: Box, button: Element): Animation {
  const { x, y, scale } = wayTo(full, button.getBoundingClientRect()), hold = { fill: "forwards" as const }, add = { ...hold, composite: "add" as const };
  partsOf(box).forEach((p) => play(p, [{}, { opacity: 0 }], HOME_MS * 0.4, { easing: "linear", ...hold }));
  // closed halfway: on from where it is
  play(box, [{ transform: at.transform }, { transform: "none" }], HOME_MS, hold);
  play(box, [{ transform: "translateX(0px)" }, { transform: `translateX(${x}px)` }], HOME_MS, { ...add, easing: BACK });
  play(box, [{ transform: "translateY(0px)" }, { transform: `translateY(${y}px)` }], HOME_MS, { ...add, easing: BACK_LATER });
  play(box, [{ transform: "scale(1)" }, { transform: `scale(${scale})` }], HOME_MS, { ...add, easing: BACK });
  takesBack(button, HOME_MS * 0.8);
  return play(box, [{ opacity: at.opacity }, { opacity: 1, offset: 0.62 }, { opacity: 0 }], HOME_MS, { easing: "linear", ...hold });
}

/** The dialogs that are open: one gone as another comes gives it its place. */
const open = new Set<HTMLElement>();
const OF_DIALOG = "[data-dialog]";

/** The `ref` of a dialog's backdrop (`box`: the dialog in it): it comes, and leaves by itself when it is no longer drawn. */
export function useDialogGround(box: RefObject<HTMLElement | null>, sheet: boolean) {
  const asSheet = useRef(sheet);
  useEffect(() => {
    asSheet.current = sheet;
  });
  /** What it came out of; React may look at it twice (StrictMode): the same one then. */
  const opener = useRef<Press | null | undefined>(undefined);
  return useCallback((back: HTMLDivElement | null) => {
    const el = box.current;
    if (!back || !el) return;
    const inPlaceOf = [...open].some((x) => x !== back && !x.isConnected);
    open.add(back);
    if (inPlaceOf) back.dataset.came = "after";
    if (opener.current === undefined) {
      const p = pressed();
      opener.current = p && !inPlaceOf && !(p.el.closest(OF_DIALOG) && (!p.el.isConnected || p.el.closest("[data-still]"))) ? p : null;
    }
    const out = opener.current;
    if (!inPlaceOf) play(back, [{ opacity: 0 }, { opacity: 1 }], calm() ? CALM.in : DUR.base, { pseudoElement: "::before" });
    if (asSheet.current || calm() || !out) comeIn(el, asSheet.current ? "sheet" : "rise");
    else flyOut(el, out.box);
    return () => {
      const place = placeOf(back), pose = poseOf(el), full = { left: 0, top: 0, width: el.offsetWidth, height: el.offsetHeight }, at = back.getBoundingClientRect();
      // where it rests: in the middle, whatever its way is doing
      full.left = at.left + (at.width - full.width) / 2;
      full.top = at.top + (at.height - full.height) / 2;
      queueMicrotask(() => {
        if (back.isConnected) return;
        open.delete(back);
        if (!place || !still(back, place)) return;
        // another took its place: its shade stays, this one only leaves
        const next = [...open].find((x) => x.isConnected && x.dataset.came === "after"), replaced = !!next;
        if (next) delete next.dataset.came;
        const button = out?.el, home = !asSheet.current && !calm() && !!button?.isConnected && !button.closest("[data-still]") && button.getBoundingClientRect().width > 0 && !replaced;
        // the shade goes in the dialog's own time
        play(back, [{ opacity: replaced ? 0 : 1 }, { opacity: 0 }], home ? HOME_MS : outMs(asSheet.current ? "sheet" : "rise"), { pseudoElement: "::before", fill: "forwards" });
        const run = home ? flyBack(el, pose, full, button) : goOut(el, asSheet.current ? "sheet" : "rise", pose), end = () => back.remove();
        run.finished.then(end, end);
      });
    };
    // its ways are fixed for its life
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
