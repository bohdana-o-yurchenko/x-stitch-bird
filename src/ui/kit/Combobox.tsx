"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type InputHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { cx } from "./cx";
import { TEXT_MAX, frameClass, useFieldIds, type ControlSize } from "./control";
import { motion } from "./motion";
import { popoverStyle, usePopover } from "./usePopover";
import s from "./menu.module.css";

/** The list's height at most: about eight choices, then it scrolls (a long list under a field hides the form). */
const LIST_MAX = 264;

/** The choices that hold what's typed anywhere in them ("ть" finds "Чарівна Мить"), any case; nothing typed: all. */
export function matchingOptions<T extends ComboOption>(all: readonly T[], typed: string): T[] {
  const q = typed.trim().toLocaleLowerCase();
  return q ? all.filter((o) => o.value.toLocaleLowerCase().includes(q) || !!o.hint?.toLocaleLowerCase().includes(q)) : [...all];
}

export interface ComboOption {
  value: string;
  /** Shown after the value, muted (a DMC code's name). */
  hint?: string;
}

/**
 * Pick one of a list, or type a new one (B48): a text box with the matching choices under it. What's typed is the value;
 * a choice fills it in. `createLabel(text)`: when what's typed is none of the choices, a last row says what Enter will
 * do ("Add brand «…»"). Keyboard: ↓ ↑ move, Enter picks, Esc closes.
 */
export function Combobox({ value, onChange, onPick, options, createLabel, size, label, id: givenId, testId, className, error, onBlur, onKeyDown, maxLength = TEXT_MAX, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "size"> & {
  value: string;
  onChange: (value: string) => void;
  /** A choice was picked from the list (or the "Add …" row): after onChange, for a field that saves on it. */
  onPick?: (value: string) => void;
  options: readonly (string | ComboOption)[];
  createLabel?: (text: string) => string;
  size?: ControlSize;
  /** The name screen readers say (when there's no <label> for it). */
  label?: string;
  testId?: string;
  error?: boolean;
}) {
  const ids = useFieldIds({ id: givenId, error });
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(-1);
  const close = useCallback(() => setOpen(false), []);
  const { pos, place } = usePopover(input, { open, onClose: close, inside: `[data-combo-list="${id}"]`, match: true });
  const all = useMemo(() => options.map((o) => (typeof o === "string" ? { value: o } : o)), [options]);
  // while typing, the choices that hold the text; just opened, all of them
  const shown = typed ? matchingOptions(all, value) : all;
  const text = value.trim();
  const creating = !!createLabel && !!text && !all.some((o) => o.value.toLowerCase() === text.toLowerCase());
  const rows = shown.length + (creating ? 1 : 0);
  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setTyped(false);
    onPick?.(v);
  };
  const optId = (i: number) => `${id}-o${i}`;
  // moved to with the arrows: kept in sight in the scrolling list
  useEffect(() => {
    if (open && active >= 0) document.getElementById(optId(active))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);
  return (
    <>
      <input
        ref={input}
        role="combobox"
        aria-expanded={open && rows > 0}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? optId(active) : undefined}
        aria-label={label}
        {...ids}
        autoComplete="off"
        className={cx(frameClass(size), className)}
        value={value}
        maxLength={maxLength}
        data-testid={testId}
        onChange={(e) => {
          onChange(e.target.value);
          setTyped(true);
          place();
          setOpen(true);
          setActive(-1);
        }}
        onClick={() => {
          place();
          setOpen(true);
        }}
        onBlur={(e) => {
          // a press on the list keeps it (pointerdown there prevents the blur's default); a Tab away closes it
          setOpen(false);
          setTyped(false);
          onBlur?.(e);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (!open) {
              place();
              return setOpen(true);
            }
            if (rows) setActive((a) => (e.key === "ArrowDown" ? (a + 1) % rows : (a - 1 + rows) % rows));
          } else if (e.key === "Enter" && open && active >= 0) {
            e.preventDefault();
            pick(shown[active]?.value ?? text);
          } else if (e.key === "Escape" && open) {
            e.stopPropagation();
            setOpen(false);
          } else onKeyDown?.(e);
        }}
        {...rest}
      />
      {open && pos && rows > 0 && createPortal(
        <div id={`${id}-list`} data-combo-list={id} role="listbox" className={cx(s.list, motion.popIn)} style={{ ...popoverStyle(pos), maxHeight: Math.min(pos.maxHeight ?? LIST_MAX, LIST_MAX) }} onPointerDown={(e) => e.preventDefault()}>
          {shown.map((o, i) => (
            <div key={`${o.value}|${i}`} id={optId(i)} role="option" aria-selected={o.value === value} className={cx(s.option, i === active && s.active)} onPointerEnter={() => setActive(i)} onClick={() => pick(o.value)}>
              <span>{o.value}</span>
              {o.hint && <small>{o.hint}</small>}
            </div>
          ))}
          {creating && (
            <div id={optId(shown.length)} role="option" aria-selected={false} className={cx(s.option, s.create, active === shown.length && s.active)} onPointerEnter={() => setActive(shown.length)} onClick={() => pick(text)}>
              {createLabel(text)}
            </div>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
