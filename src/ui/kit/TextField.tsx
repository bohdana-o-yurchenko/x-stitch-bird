"use client";

import { useLayoutEffect, useRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cx } from "./cx";
import { TEXT_MAX, frameClass, pressFrame, useFieldIds, type ControlSize } from "./control";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";
import s from "./field.module.css";

type InputBase = Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "onChange" | "value"> & { testId?: string; error?: boolean };

/** A line of text. */
export function TextField({ size, value, onChange, id, error, testId, className, ref, maxLength = TEXT_MAX, ...rest }: InputBase & { size?: ControlSize; value: string; onChange: (value: string) => void; ref?: React.Ref<HTMLInputElement> }) {
  const ids = useFieldIds({ id, error });
  return <input ref={ref} type="text" className={cx(frameClass(size), className)} value={value} onChange={(e) => onChange(e.target.value)} data-testid={testId} maxLength={maxLength} {...ids} {...rest} />;
}

/**
 * The one search box (B64): `label` is its placeholder and its name; focusing it selects what's typed (type to
 * replace); ✕ and Esc clear it. The app's own is `common/SearchField`, with the ✕ named.
 */
export function SearchField({ size, label, placeholder, value, onChange, onKeyDown, clearLabel, testId, className, ref, ...rest }: InputBase & { size?: ControlSize; label: string; value: string; onChange: (value: string) => void; /** The ✕ button's name. */ clearLabel: string; ref?: React.Ref<HTMLInputElement> }) {
  const own = useRef<HTMLInputElement>(null);
  const input = (el: HTMLInputElement | null) => {
    own.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) (ref as React.RefObject<HTMLInputElement | null>).current = el;
  };
  return (
    <span className={cx(frameClass(size), s.wrap, className)} onMouseDown={pressFrame}>
      <Icon name="search" />
      <input
        ref={input}
        type="search"
        placeholder={placeholder ?? label}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.stopPropagation();
            onChange("");
          }
          onKeyDown?.(e);
        }}
        data-testid={testId}
        {...rest}
      />
      {value && !rest.disabled && (
        <IconButton icon="x" size="sm" variant="quiet" label={clearLabel} className={s.clear} tabIndex={-1} onClick={() => { onChange(""); own.current?.focus(); }} />
      )}
    </span>
  );
}

/** A text of several lines (Enter = a new line) that grows to show all of it; measured before paint. */
export function TextArea({ size, value, onChange, id, error, testId, className, ref, maxLength = TEXT_MAX, ...rest }: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value"> & { testId?: string; error?: boolean; size?: ControlSize; value: string; onChange: (value: string) => void; ref?: React.Ref<HTMLTextAreaElement> }) {
  const ids = useFieldIds({ id, error });
  const own = useRef<HTMLTextAreaElement>(null);
  const el = (n: HTMLTextAreaElement | null) => {
    own.current = n;
    if (typeof ref === "function") ref(n);
    else if (ref) (ref as React.RefObject<HTMLTextAreaElement | null>).current = n;
  };
  useLayoutEffect(() => {
    const n = own.current;
    if (!n) return;
    n.style.height = "auto";
    n.style.height = `${n.scrollHeight + n.offsetHeight - n.clientHeight}px`;
  }, [value]);
  return <textarea ref={el} rows={3} className={cx(frameClass(size), s.area, className)} value={value} onChange={(e) => onChange(e.target.value)} data-testid={testId} maxLength={maxLength} {...ids} {...rest} />;
}
