"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cx, motion, Tooltip } from "../kit";
import { splitKey } from "../kit/Tooltip";
import { useFormFactor } from "../hooks/useFormFactor";
import s from "./tooltips.module.css";

/** Quick, but not under a pointer that only passes. */
const DELAY_MS = 100;

type Tip = { text: string; anchor: DOMRect };

/**
 * The app's hints: every element with a `title` shows it in the kit's Tooltip, DELAY_MS after the pointer comes or as the
 * keyboard reaches it, greyed controls too; never on touch. While it is shown the element's `title` is taken off (so the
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
    const hide = () => {
      clearTimeout(timer);
      if (current && !current.el.hasAttribute("title")) current.el.setAttribute("title", current.title);
      current = null;
      setTip(null);
    };
    const show = (el: Element | null) => {
      hide();
      const title = el?.getAttribute("title");
      // what it opened is there: the hint would lie over it
      if (!el || !title || el.getAttribute("aria-expanded") === "true") return;
      el.removeAttribute("title");
      current = { el, title };
      timer = setTimeout(() => setTip({ text: title, anchor: el.getBoundingClientRect() }), DELAY_MS);
    };
    const over = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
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
      if (el.matches("button:focus-visible, a:focus-visible, [role=meter]:focus-visible")) show(el.closest("[title]") === el ? el : null);
    };
    document.addEventListener("pointerover", over);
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
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("pointerdown", hide, true);
      window.removeEventListener("keydown", hide, true);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("blur", hide);
    };
  }, [laptop]);

  // below the element, flipped above near the bottom, kept inside the window
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !tip) return;
    const a = tip.anchor, w = el.offsetWidth, h = el.offsetHeight;
    const left = Math.max(8, Math.min(window.innerWidth - w - 8, a.left + a.width / 2 - w / 2));
    const top = a.bottom + 6 + h > window.innerHeight - 8 ? a.top - 6 - h : a.bottom + 6;
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
    el.style.visibility = "visible";
  }, [tip]);

  if (!tip) return null;
  const { text, keys } = splitKey(tip.text);
  return <Tooltip ref={box} keys={keys} className={cx(s.place, motion.fadeIn)} testId="tooltip">{text}</Tooltip>;
}
