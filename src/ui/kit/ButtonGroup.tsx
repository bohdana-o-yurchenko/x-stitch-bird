"use client";

import { createContext, useContext, useRef, type ButtonHTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "./cx";
import s from "./group.module.css";

export interface GroupOption<T> {
  value: T;
  label: ReactNode;
  /** The tooltip; and the name, when the label is an icon. */
  title?: string;
  /** The name screen readers say, when the label alone doesn't say it ("1" → "Brush size 1"). */
  name?: string;
  disabled?: boolean;
  testId?: string;
  /** More attributes on the button (`data-mode`…). */
  data?: Record<`data-${string}`, string | number | undefined>;
  className?: string;
  /** Tabs only: a button of its own beside the tab, in its frame (remove this brand). */
  extra?: ReactNode;
}

export type GroupLook = "seg" | "pill" | "icon" | "card" | "chip" | "bar" | "tray" | "round";

/** The group's look, for a row of links (`<nav className={groupClass()}>`, the current one `aria-current`). */
export function groupClass({ look = "seg", size = "md" }: { look?: GroupLook; size?: "sm" | "md" | "lg" } = {}) {
  return cx(s[look], size !== "md" && s[size]);
}

/** A chosen item's class, for a nav in the group's look whose items aren't GroupItems (links, a two-way switch). */
export const groupOnClass = s.on;

/** ← → (and ↑ ↓) move to the next one and press it, as radios do. */
function arrows(e: KeyboardEvent<HTMLElement>, select: (el: HTMLElement) => void) {
  const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
  if (!delta) return;
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>(":scope > button:not(:disabled), :scope > span > button[role]:not(:disabled)")];
  const i = all.indexOf(document.activeElement as HTMLElement);
  if (i < 0) return;
  e.preventDefault();
  const next = all[(i + delta + all.length) % all.length];
  if (!next) return;
  next.focus();
  select(next);
}

/**
 * One of several, side by side (B64): the chosen one shown. `mode`:
 * - "radio" (default): a choice — one is always chosen; ← → move between them (a radio group).
 * - "pressed": buttons that show which one is on (`aria-pressed`) — for a choice where none may be on, or a row of
 *   views; each button is its own Tab stop.
 * Looks: seg (joined, filled), pill (a tray, raised), icon (tiles, ringed), round (separate filters).
 */
export function ButtonGroup<T extends string | number | boolean | null>({ options = [], value, onChange, label, look = "seg", size = "md", mode = "radio", className, testId, data, children }: {
  /** The choices; or `GroupItem`s as children. */
  options?: readonly GroupOption<T>[];
  value?: T | null;
  onChange?: (value: T) => void;
  /** The group's name for screen readers. */
  label?: string;
  look?: GroupLook;
  size?: "sm" | "md" | "lg";
  mode?: "radio" | "pressed";
  className?: string;
  testId?: string;
  /** More attributes on the group (`data-guide`…). */
  data?: Record<`data-${string}`, string | undefined>;
  /** Something after the buttons, inside the frame. */
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const radio = mode === "radio";
  const chosen = options.findIndex((o) => o.value === value);
  return (
    <div
      ref={ref}
      className={cx(s[look], size !== "md" && s[size], className)}
      role={radio ? "radiogroup" : "group"}
      aria-label={label}
      data-testid={testId}
      onKeyDown={radio ? (e) => arrows(e, (el) => el.click()) : undefined}
      {...data}
    >
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            className={cx(on && s.on, o.className)}
            role={radio ? "radio" : undefined}
            aria-checked={radio ? on : undefined}
            aria-pressed={radio ? undefined : on}
            tabIndex={radio ? (on || (chosen < 0 && i === 0) ? 0 : -1) : undefined}
            title={o.title}
            aria-label={o.name ?? (typeof o.label === "string" ? undefined : o.title)}
            disabled={o.disabled}
            data-testid={o.testId}
            onClick={() => onChange?.(o.value)}
            {...o.data}
          >
            {o.label}
          </button>
        );
      })}
      <GroupMode.Provider value={mode}>{children}</GroupMode.Provider>
    </div>
  );
}

const GroupMode = createContext<"radio" | "pressed">("pressed");

/**
 * One button of a ButtonGroup written out by hand (its own onClick): `on` marks the chosen one; the group gives it its
 * role. In a radio group only the chosen one is a Tab stop — mark one `on`.
 */
export function GroupItem({ on, className, testId, type = "button", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { on: boolean; testId?: string }) {
  const radio = useContext(GroupMode) === "radio";
  return (
    <button
      type={type}
      className={cx(on && s.on, className)}
      role={radio ? "radio" : undefined}
      aria-checked={radio ? on : undefined}
      aria-pressed={radio ? undefined : on}
      tabIndex={radio && !on ? -1 : undefined}
      data-testid={testId}
      {...rest}
    />
  );
}

/**
 * Tabs (B64): a row that switches what's shown under it — the ButtonGroup's looks, a tab list's roles. `idOf(value)`
 * names each tab panel (`<TabPanel>` takes the same id), so tab and panel belong together.
 */
export function Tabs<T extends string | number>({ options, value, onChange, label, look = "seg", size = "md", className, testId, children }: {
  options: readonly GroupOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
  look?: GroupLook;
  size?: "sm" | "md" | "lg";
  className?: string;
  testId?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cx(s[look], size !== "md" && s[size], className)} role="tablist" aria-label={label} data-testid={testId} onKeyDown={(e) => arrows(e, (el) => el.click())}>
      {options.map((o) => {
        const on = o.value === value;
        const tab = (
          <button
            key={String(o.value)}
            type="button"
            role="tab"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            className={cx(on && s.on, o.className)}
            title={o.title}
            aria-label={o.name ?? (typeof o.label === "string" ? undefined : o.title)}
            disabled={o.disabled}
            data-testid={o.testId}
            onClick={() => onChange(o.value)}
            {...o.data}
          >
            {o.label}
          </button>
        );
        if (!o.extra) return tab;
        return (
          <span key={String(o.value)} className={cx(s.withExtra, on && s.on)}>
            {tab}
            {o.extra}
          </span>
        );
      })}
      {children}
    </div>
  );
}
