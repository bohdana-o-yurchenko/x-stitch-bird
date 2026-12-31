"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cx, motion, Tooltip } from "../kit";
import { splitKey } from "../kit/Tooltip";
import { useFormFactor } from "../hooks/useFormFactor";
import { hintPlace } from "./hintPlace";
import s from "./tooltips.module.css";

/** How long the pointer rests before a hint comes: not while it only passes. Among the editor's signs (inside
 * `data-hints="quick"`: its bar, its side panel) a hint is how one learns them, so it comes a little sooner; at 150 they distracted. */
const DELAY_MS = 500, QUICK_MS = 350;

type Point = { x: number; y: number };
type Tip = { text: string; anchor: DOMRect; pointer: Point | null };

/**
 * The app's hints: every element with a `title` shows it in the kit's Tooltip, DELAY_MS (QUICK_MS) after the pointer comes, or
 * at once as the keyboard reaches it, greyed controls too; never on touch. While it is shown the element's `title` is taken off (so the
 * browser's own slow one stays away) and put back on leave.
 */
export function Tooltips() {
  const laptop = useFormFactor() === "laptop";
  const [tip, setTip] = useState<Tip | null>(null);
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!laptop) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let current: { el: Element; title: string } | null = null;
    let pointer: Point | null = null;
    const hide = () => {
      clearTimeout(timer);
      if (current && !current.el.hasAttribute("title")) current.el.setAttribute("title", current.title);
      current = null;
      setTip(null);
    };
    const show = (el: Element | null, keyboard = false) => {
      hide();
      const title = el?.getAttribute("title");
      // what it opened is there: the hint would lie over it
      if (!el || !title || el.getAttribute("aria-expanded") === "true") return;
      el.removeAttribute("title");
      current = { el, title };
      const come = () => setTip({ text: title, anchor: el.getBoundingClientRect(), pointer: keyboard ? null : pointer });
      if (keyboard) come();
      else timer = setTimeout(come, el.closest('[data-hints="quick"]') ? QUICK_MS : DELAY_MS);
    };
    const moved = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY };
    };
    const over = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      moved(e);
      // the element with the closest title wins: a button inside a row with its own title shows the button's
      const el = (e.target as Element | null)?.closest?.("[title]") ?? null;
      if (current?.el.contains(e.target as Node) && (!el || !current.el.contains(el))) return;
      show(el);
    };
    const out = (e: PointerEvent) => {
      if (current && !current.el.contains(e.relatedTarget as Node | null)) hide();
    };
    const focus = (e: FocusEvent) => {
      const el = e.target as Element;
      if (el.matches("button:focus-visible, a:focus-visible, [role=meter]:focus-visible")) show(el.closest("[title]") === el ? el : null, true);
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("pointermove", moved, { passive: true });
    document.addEventListener("pointerout", out);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", hide);
    document.addEventListener("pointerdown", hide, true);
    window.addEventListener("keydown", hide, true);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("blur", hide);
    return () => {
      hide();
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointermove", moved);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("pointerdown", hide, true);
      window.removeEventListener("keydown", hide, true);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("blur", hide);
    };
  }, [laptop]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !tip) return;
    const { left, top } = hintPlace(tip.anchor, el.offsetWidth, el.offsetHeight, { w: window.innerWidth, h: window.innerHeight }, tip.pointer);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    el.style.visibility = "visible";
  }, [tip]);

  if (!tip) return null;
  const { text, keys } = splitKey(tip.text);
  return <Tooltip ref={box} keys={keys} className={cx(s.place, motion.fadeIn)} testId="tooltip">{text}</Tooltip>;
}
