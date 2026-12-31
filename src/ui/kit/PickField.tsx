"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type InputHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { cx } from "./cx";
import f from "./field.module.css";
import { useGround } from "./ground";
import { useFloatHost } from "./host";
import { Icon } from "./Icon";
import { PICK_MAX, pickStyles as s } from "./PickList";
import { TEXT_MAX, frameClass, pressFrame, useFieldIds, type ControlSize } from "./control";
import { popoverStyle, usePopover } from "./usePopover";

/** The choices that hold what's typed anywhere in them ("ть" finds "Чарівна Мить"), any case; nothing typed: all. */
export function matchingOptions<T extends PickOption>(all: readonly T[], typed: string): T[] {
  const q = typed.trim().toLocaleLowerCase();
  return q ? all.filter((o) => o.value.toLocaleLowerCase().includes(q) || !!o.hint?.toLocaleLowerCase().includes(q)) : [...all];
}

export interface PickOption {
  value: string;
  /** Shown after the value, muted (a DMC code's name). */
  hint?: string;
}

/**
 * Pick one of a list, or type a new one (B48): a field with the matching choices under it. What's typed is the value;
 * a choice fills it in. `createLabel(text)`: when what's typed is none of the choices, a last row says what Enter will
 * do ("Add brand «…»"). Keyboard: ↓ ↑ move, Enter picks, Esc closes.
 */
export function PickField({ value, onChange, onPick, options, createLabel, plainCreate, size, label, id: givenId, testId, className, error, onBlur, onKeyDown, maxLength = TEXT_MAX, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "size"> & {
  value: string;
  onChange: (value: string) => void;
  /** A choice was picked from the list (or the "Add …" row): after onChange, for a field that saves on it. */
  onPick?: (value: string) => void;
  options: readonly (string | PickOption)[];
  createLabel?: (text: string) => string;
  /** It takes a new name, but adds nothing (a rename): no "+". */
  plainCreate?: boolean;
  size?: ControlSize;
  /** The name screen readers say (when there's no <label> for it). */
  label?: string;
  testId?: string;
  error?: boolean;
}) {
  const ids = useFieldIds({ id: givenId, error });
  const id = useId(), host = useFloatHost();
  const frame = useRef<HTMLSpanElement>(null), input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [ground] = useGround("pop", { opener: frame });
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(-1);
  const close = useCallback(() => setOpen(false), []);
  const { pos, place } = usePopover(frame, { open, onClose: close, inside: `[data-pick-list="${id}"]`, match: true });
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
      <span ref={frame} className={cx(frameClass(size), f.wrap, s.field, className)} onMouseDown={pressFrame}>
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
        <Icon name="down" size="sm" />
      </span>
      {open && pos && rows > 0 && createPortal(
        <div ref={ground} id={`${id}-list`} data-pick-list={id} role="listbox" aria-label={label} className={s.under} style={{ ...popoverStyle(pos), width: Math.max(pos.minWidth ?? 0, 200), maxHeight: Math.min(pos.maxHeight ?? PICK_MAX, PICK_MAX) }} onPointerDown={(e) => e.preventDefault()}>
          {shown.map((o, i) => (
            <div key={`${o.value}|${i}`} id={optId(i)} role="option" aria-selected={o.value === value} className={cx(s.row, i === active && s.active)} onPointerEnter={() => setActive(i)} onClick={() => pick(o.value)}>
              <span className={s.words}>{o.value}</span>
              {o.hint && <span className={s.note}>{o.hint}</span>}
              {o.value === value && <Icon name="check" className={s.tick} />}
            </div>
          ))}
          {creating && (
            <>
              {shown.length > 0 && <div className={s.sep} />}
              <div id={optId(shown.length)} role="option" aria-selected={false} className={cx(s.row, active === shown.length && s.active)} onPointerEnter={() => setActive(shown.length)} onClick={() => pick(text)}>
                {!plainCreate && <Icon name="plus" />}
                <span className={s.words}>{createLabel(text)}</span>
              </div>
            </>
          )}
        </div>,
        host ?? document.body,
      )}
    </>
  );
}
