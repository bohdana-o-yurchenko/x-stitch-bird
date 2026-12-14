"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { Button, IconButton } from "./Button";
import type { ControlSize } from "./control";
import { cx } from "./cx";
import { Popover } from "./Popover";
import f from "./field.module.css";
import s from "./date.module.css";

/** A day as the app keeps it: "YYYY-MM-DD" (local, no time). */
export type IsoDay = string;

export interface CalendarTexts {
  /** "Previous month" / "Next month" — the arrows' names. */
  prev: string;
  next: string;
  /** The button that goes to (and picks) today. */
  today: string;
}

const DAY = 86_400_000;
/** Days as UTC midnights: no daylight-saving hour can move one to the day before. */
const toTime = (iso: IsoDay) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const toIso = (t: number) => new Date(t).toISOString().slice(0, 10);
const isDay = (v: string | undefined): v is IsoDay => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
const todayIso = () => {
  const d = new Date();
  return toIso(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
};
const monthOf = (iso: IsoDay) => iso.slice(0, 7);
const addMonths = (iso: IsoDay, n: number) => {
  const y = +iso.slice(0, 4), m = +iso.slice(5, 7) - 1 + n, d = +iso.slice(8, 10);
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return toIso(Date.UTC(y, m, Math.min(d, last)));
};
const clamp = (iso: IsoDay, min?: IsoDay, max?: IsoDay) => (min && iso < min ? min : max && iso > max ? max : iso);
const cap = (t: string) => t.charAt(0).toLocaleUpperCase() + t.slice(1);

/** Monday or Sunday first, as the language has it (uk, en-GB: Monday; en-US: Sunday). */
export function weekStart(locale: string) {
  try {
    const l = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
    const day = (l.getWeekInfo?.() ?? l.weekInfo)?.firstDay;
    if (day) return day % 7;
  } catch {
    // an unknown locale: Monday, as most of the world
  }
  return locale.toLowerCase() === "en-us" ? 0 : 1;
}

/** A day the way people read it: "8 Dec 2026" / "8 груд. 2026 р.". */
export function formatDay(iso: IsoDay, locale: string) {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(toTime(iso));
}

/**
 * A month of days to pick one from (B66): ‹ month › on top, a fixed 6-week grid (it never changes height between
 * months), "Today" under it. Keyboard: ← → a day, ↑ ↓ a week, PageUp / PageDown a month, Home / End the week's ends,
 * Enter or Space picks. Days outside `min`…`max` can't be picked.
 */
export function Calendar({ value, onChange, min, max, locale, texts, autoFocus, testId }: {
  value: IsoDay | "";
  onChange: (value: IsoDay) => void;
  min?: IsoDay;
  max?: IsoDay;
  locale: string;
  texts: CalendarTexts;
  /** Focus the chosen day (or today) when it shows — as it opens in a popover. */
  autoFocus?: boolean;
  testId?: string;
}) {
  const today = todayIso();
  const [active, setActive] = useState(() => clamp(isDay(value) ? value : today, min, max));
  const [view, setView] = useState(() => monthOf(active));
  const grid = useRef<HTMLDivElement>(null);
  const focusNext = useRef(!!autoFocus);
  useLayoutEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    grid.current?.querySelector<HTMLButtonElement>("[tabindex='0']")?.focus({ preventScroll: true });
  });

  const fmt = useMemo(() => ({
    month: new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }),
    weekday: new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }),
    full: new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC" }),
  }), [locale]);
  const first = weekStart(locale);
  const start = toTime(`${view}-01`);
  const lead = (new Date(start).getUTCDay() - first + 7) % 7;
  const days = Array.from({ length: 42 }, (_, i) => toIso(start + (i - lead) * DAY));
  // 4 Jan 1970 was a Sunday
  const weekdays = Array.from({ length: 7 }, (_, i) => fmt.weekday.format((3 + ((first + i) % 7)) * DAY));
  const out = (iso: IsoDay) => (!!min && iso < min) || (!!max && iso > max);

  const go = (iso: IsoDay, focus = true) => {
    const to = clamp(iso, min, max);
    setActive(to);
    setView(monthOf(to));
    focusNext.current = focus;
  };
  const shift = (n: number) => {
    const to = addMonths(`${view}-01`, n);
    setView(monthOf(to));
    const keep = addMonths(active, n);
    setActive(clamp(monthOf(keep) === monthOf(to) ? keep : to, min, max));
  };
  const onKey = (e: KeyboardEvent) => {
    const t = toTime(active);
    const wd = (new Date(t).getUTCDay() - first + 7) % 7;
    const moves: Record<string, () => IsoDay> = {
      ArrowLeft: () => toIso(t - DAY),
      ArrowRight: () => toIso(t + DAY),
      ArrowUp: () => toIso(t - 7 * DAY),
      ArrowDown: () => toIso(t + 7 * DAY),
      PageUp: () => addMonths(active, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(active, e.shiftKey ? 12 : 1),
      Home: () => toIso(t - wd * DAY),
      End: () => toIso(t + (6 - wd) * DAY),
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    go(move());
  };
  const prevOff = !!min && `${view}-01` <= min;
  const nextOff = !!max && addMonths(`${view}-01`, 1) > max;

  return (
    <div className={s.calendar} data-testid={testId}>
      <div className={s.head}>
        <IconButton label={texts.prev} className={s.arrow} disabled={prevOff} onClick={() => shift(-1)} testId="calendar-prev">
          <Chevron left />
        </IconButton>
        <b className={s.month} aria-live="polite">{cap(fmt.month.format(start))}</b>
        <IconButton label={texts.next} className={s.arrow} disabled={nextOff} onClick={() => shift(1)} testId="calendar-next">
          <Chevron />
        </IconButton>
      </div>
      <div className={s.weekdays} aria-hidden>
        {weekdays.map((w, i) => <span key={i}>{w}</span>)}
      </div>
      <div ref={grid} className={s.days} onKeyDown={onKey}>
        {days.map((iso) => (
          <button
            key={iso}
            type="button"
            className={s.day}
            tabIndex={iso === active ? 0 : -1}
            disabled={out(iso)}
            aria-label={cap(fmt.full.format(toTime(iso)))}
            aria-pressed={iso === value}
            aria-current={iso === today ? "date" : undefined}
            data-outside={monthOf(iso) !== view || undefined}
            data-day={iso}
            onClick={() => {
              setActive(iso);
              onChange(iso);
            }}
            onFocus={() => iso !== active && setActive(iso)}
          >
            {+iso.slice(8, 10)}
          </button>
        ))}
      </div>
      <div className={s.foot}>
        <Button variant="ghost" size="sm" disabled={out(today)} onClick={() => { go(today, false); onChange(today); }} testId="calendar-today">
          {texts.today}
        </Button>
      </div>
    </div>
  );
}

/**
 * The one date field (B66): a control showing the day ("8 Dec 2026") that opens a `Calendar` in a popover — the same
 * look in every browser and theme, instead of the browser's own <input type=date>. Value: "YYYY-MM-DD" or "" (none
 * yet: `placeholder` shows). Picking a day closes it and gives the focus back. `defaultOpen` + `onClose`: an in-place
 * edit (a diary row) that opens at once and ends when the calendar closes, picked or not.
 */
export function DateField({ value, onChange, min, max, locale, texts, placeholder = "", size = "sm", label, defaultOpen, onClose, disabled, error, testId, className, ref }: {
  value: IsoDay | "";
  onChange: (value: IsoDay) => void;
  min?: IsoDay;
  max?: IsoDay;
  locale: string;
  texts: CalendarTexts & { /** The popover's name: "Choose a date". */ choose: string };
  placeholder?: string;
  size?: ControlSize;
  /** The name screen readers say (when there's no <label> around it). */
  label?: string;
  defaultOpen?: boolean;
  /** The calendar closed (a day picked, Esc, a press outside). */
  onClose?: () => void;
  disabled?: boolean;
  error?: boolean;
  testId?: string;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
}) {
  const anchor = useRef<HTMLButtonElement | null>(null);
  // open from the start: the control's ref is set before the popover places itself by it
  const [open, setOpen] = useState(!!defaultOpen);
  const close = useCallback((refocus = true) => {
    setOpen(false);
    onClose?.();
    if (refocus) anchor.current?.focus({ preventScroll: true });
  }, [onClose]);
  const dismiss = useCallback(() => close(false), [close]);
  const setRef = (el: HTMLButtonElement | null) => {
    anchor.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) (ref as React.RefObject<HTMLButtonElement | null>).current = el;
  };
  // Tab stays inside the calendar while it's open (the dialog under it would take it away otherwise)
  const trap = (e: KeyboardEvent<HTMLDivElement>) => {
    // the keys are the calendar's: not the dialog's (Tab, Esc) nor the page's shortcuts
    e.stopPropagation();
    if (e.key === "Escape") return close();
    if (e.key !== "Tab") return;
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled)")].filter((b) => b.tabIndex >= 0);
    const at = all.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
  };
  const shown = isDay(value) ? formatDay(value, locale) : placeholder;
  return (
    <>
      <button
        ref={setRef}
        type="button"
        className={cx(f.control, size !== "sm" && f[size], s.field, className)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label ? `${label}: ${shown}` : undefined}
        disabled={disabled}
        data-invalid={error || undefined}
        data-testid={testId}
        data-value={value || undefined}
        data-empty={!isDay(value) || undefined}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <span className={s.value}>{shown}</span>
        <CalendarIcon />
      </button>
      <Popover anchor={anchor} open={open} onClose={dismiss} label={texts.choose} className={s.popover} testId={testId && `${testId}-calendar`}>
        <div onKeyDown={trap}>
          <Calendar value={value} min={min} max={max} locale={locale} texts={texts} autoFocus
            onChange={(v) => {
              onChange(v);
              close();
            }} />
        </div>
      </Popover>
    </>
  );
}

function Chevron({ left }: { left?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={left ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg className={s.icon} width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden>
      <rect x="2" y="3" width="12" height="11" rx="2" />
      <path d="M2 6.5h12M5.5 1.8v2.4M10.5 1.8v2.4" />
    </svg>
  );
}
