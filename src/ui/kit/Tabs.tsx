"use client";

import { useContext, useRef, type KeyboardEvent, type ReactNode } from "react";
import { FieldContext } from "./control";
import { cx } from "./cx";
import { Icon, type IconName } from "./Icon";
import { useGlide } from "./motion";
import s from "./tabs.module.css";

export interface TabOption<T> {
  value: T;
  label?: ReactNode;
  icon?: IconName;
  /** A small picture of what it gives, before the word or instead of it. */
  picture?: ReactNode;
  /** The tooltip; and the name, when there is no word. */
  title?: string;
  /** The name screen readers say, when the word alone doesn't say it ("1" → "Brush size 1"). */
  name?: string;
  disabled?: boolean;
  /** Can't be chosen, and why: still reached and pointed at, so the reason is read. */
  locked?: string | null;
  testId?: string;
  /** More attributes on the button (`data-mode`…). */
  data?: Record<`data-${string}`, string | number | undefined>;
  /** A button of its own beside it (remove this brand). */
  extra?: ReactNode;
}

interface Look {
  /** choice: one line round all, the chosen one tinted · page: the tabs of a page on a thin line, the current one underlined ·
   *  round: each a round picture with its word under it, the chosen one ringed. */
  look?: "choice" | "page" | "round";
  /** sm 30: a side panel, a toolbar · md 34 · lg 48: a touch target. */
  size?: "sm" | "md" | "lg";
  /** As wide as its place, shared between them. */
  wide?: boolean;
  /** On a soft ground: no line, the page's colour. */
  soft?: boolean;
}

/** The look for a row of links (`<nav className={tabsClass()}>`, the current one `aria-current`). */
export function tabsClass({ look = "choice", size = "md", wide, soft }: Look = {}) {
  return cx(s[look], size !== "md" && s[size], wide && s.wide, soft && s.soft);
}

/** ← → (and ↑ ↓) move to the next one and press it, as radios do. */
function arrows(e: KeyboardEvent<HTMLElement>) {
  const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
  if (!delta) return;
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>(":scope > button:not(:disabled), :scope > span > button[role]:not(:disabled)")];
  const i = all.indexOf(document.activeElement as HTMLElement);
  if (i < 0) return;
  e.preventDefault();
  const next = all[(i + delta + all.length) % all.length];
  next?.focus();
  next?.click();
}

const GROUP = { radio: "radiogroup", pressed: "group", tabs: "tablist" } as const;

/**
 * One of several, side by side. `mode` is what it is for the keyboard and a screen reader:
 * - radio: a choice, one is always chosen; one Tab stop, ← → move between them.
 * - pressed: buttons that show which one is on, for a choice where none may be; each is a Tab stop.
 * - tabs: what is shown under it changes; ← → too.
 */
export function Tabs<T extends string | number | boolean | null>({ options, value, onChange, label, look = "choice", mode = look === "page" ? "tabs" : "radio", size, wide, soft, still, disabled, className, testId, data, beside, children }: Look & {
  options: readonly TabOption<T>[];
  value: T | null | undefined;
  onChange: (value: T) => void;
  /** The group's name for screen readers, when no `Field` or `Choice` round it says it. */
  label?: string;
  mode?: "radio" | "pressed" | "tabs";
  /** The tint doesn't travel: a tool in hand is lit at once. */
  still?: boolean;
  /** All of them (until the list comes). */
  disabled?: boolean;
  /** Layout only. */
  className?: string;
  testId?: string;
  /** More attributes on the group (`data-guide`…). */
  data?: Record<`data-${string}`, string | undefined>;
  /** page: what stands on their line after them (the "?", the open tab's buttons), outside the list of tabs; the line is under all of it. */
  beside?: ReactNode;
  /** Something after them, inside the line. */
  children?: ReactNode;
}) {
  const group = useRef<HTMLDivElement>(null), none = useRef<HTMLDivElement>(null);
  const labelId = useContext(FieldContext)?.labelId;
  useGlide(still || look !== "choice" ? none : group);
  const chosen = options.findIndex((o) => o.value === value);
  const line = beside !== undefined && look === "page";
  const tabs = (
    <div ref={group} className={cx(tabsClass({ look, size, wide, soft }), !line && className)} role={GROUP[mode]} aria-label={label} aria-labelledby={label ? undefined : labelId} data-testid={testId} onKeyDown={mode === "pressed" ? undefined : arrows} {...data}>
      {options.map((o, i) => {
        const on = i === chosen;
        const button = (
          <button key={String(o.value)} type="button" role={mode === "radio" ? "radio" : mode === "tabs" ? "tab" : undefined}
            aria-checked={mode === "radio" ? on : undefined} aria-selected={mode === "tabs" ? on : undefined} aria-pressed={mode === "pressed" ? on : undefined}
            tabIndex={mode === "pressed" || on || (chosen < 0 && i === 0) ? 0 : -1}
            title={o.locked ?? o.title} aria-label={o.name ?? (o.label === undefined || typeof o.label !== "string" ? o.title : undefined)} aria-disabled={!!o.locked || undefined} disabled={disabled || o.disabled}
            data-testid={o.testId} onClick={() => !o.locked && onChange(o.value)} {...o.data}>
            {o.icon && <Icon name={o.icon} size="sm" />}
            {o.picture}
            {typeof o.label === "string" ? <span className={s.word} data-word={o.label}>{o.label}</span> : o.label}
          </button>
        );
        return o.extra ? <span key={String(o.value)}>{button}{o.extra}</span> : button;
      })}
      {children}
    </div>
  );
  return line ? <div className={cx(s.line, className)}>{tabs}{beside}</div> : tabs;
}
