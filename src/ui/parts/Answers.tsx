"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import s from "./parts.module.css";

const nameOf = (el: Element) => (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 60);

/**
 * Round a part: every press of a button or a link in it is answered in the corner, also when the example has nothing to do
 * for it, and a link says where it leads instead of leaving the page.
 */
export function Answers({ children }: { children: ReactNode }) {
  const [last, setLast] = useState({ text: "", times: 0 });
  const pressed = (e: MouseEvent) => {
    const el = (e.target as Element).closest("button, a[href]");
    if (!el || e.metaKey || e.ctrlKey || e.shiftKey) return;
    let text = `Pressed: ${nameOf(el)}`;
    if (el instanceof HTMLAnchorElement && el.target !== "_blank") {
      e.preventDefault();
      text = `Leads to ${el.getAttribute("href")}`;
    }
    setLast((was) => ({ text, times: was.text === text ? was.times + 1 : 1 }));
  };
  return (
    <div onClickCapture={pressed}>
      {children}
      <div className={s.answer} aria-live="polite" data-testid="parts-answer">{last.text}{last.times > 1 && ` × ${last.times}`}</div>
    </div>
  );
}
