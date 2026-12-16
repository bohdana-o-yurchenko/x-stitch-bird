"use client";

import { useLayoutEffect, useRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cx } from "./cx";
import { TEXT_MAX, type ControlSize } from "./control";
import s from "./field.module.css";

type InputBase = Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "onChange" | "value"> & { testId?: string; error?: boolean };

/** A one-line text input in the app's look. */
export function TextField({ size = "sm", value, onChange, error, testId, className, ref, maxLength = TEXT_MAX, ...rest }: InputBase & { size?: ControlSize; value: string; onChange: (value: string) => void; ref?: React.Ref<HTMLInputElement> }) {
  return <input ref={ref} className={cx(s.control, size !== "sm" && s[size], className)} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={error || undefined} data-testid={testId} maxLength={maxLength} {...rest} />;
}

/**
 * The one search box (B64): `label` is its placeholder and its name; focusing it selects what's typed (type to
 * replace); ✕ and Esc clear it. sm: dialogs, side panel · md: a page's toolbar · lg: the help's big search.
 */
export function SearchField({ size = "sm", label, placeholder, value, onChange, onKeyDown, clearLabel = "✕", testId, className, inputClassName, ref, ...rest }: InputBase & { size?: ControlSize; label: string; value: string; onChange: (value: string) => void; /** The ✕ button's name. */ clearLabel?: string; inputClassName?: string; ref?: React.Ref<HTMLInputElement> }) {
  const own = useRef<HTMLInputElement>(null);
  const input = (el: HTMLInputElement | null) => {
    own.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) (ref as React.RefObject<HTMLInputElement | null>).current = el;
  };
  return (
    <span className={cx(s.search, className)}>
      <input
        ref={input}
        type="search"
        className={cx(s.control, size !== "sm" && s[size], inputClassName)}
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
      {value && (
        <button type="button" className={s.clear} aria-label={clearLabel} title={clearLabel} tabIndex={-1} onClick={() => { onChange(""); own.current?.focus(); }}>
          ✕
        </button>
      )}
    </span>
  );
}

/** A text of several lines (Enter = a new line) that grows to show all of it; measured before paint. */
export function TextArea({ size = "sm", value, onChange, error, testId, className, ref, maxLength = TEXT_MAX, ...rest }: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value"> & { testId?: string; error?: boolean; size?: ControlSize; value: string; onChange: (value: string) => void; ref?: React.Ref<HTMLTextAreaElement> }) {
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
  return <textarea ref={el} rows={2} className={cx(s.control, s.grow, size !== "sm" && s[size], className)} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={error || undefined} data-testid={testId} maxLength={maxLength} {...rest} />;
}
