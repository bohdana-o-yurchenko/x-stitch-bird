"use client";

import { Children, Fragment, isValidElement, useCallback, useId, useLayoutEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal, flushSync } from "react-dom";
import { cx } from "./cx";
import { frameClass, useFieldIds, type ControlSize } from "./control";
import { useDevice } from "./device";
import { useGround } from "./ground";
import { useFloatHost } from "./host";
import { Icon } from "./Icon";
import { Modal } from "./Modal";
import { whenBack } from "./overlays";
import { FirstLetters, stepTo } from "./selectKeys";
import { popoverStyle, usePopover } from "./usePopover";
import f from "./field.module.css";
import m from "./menu.module.css";
import s from "./select.module.css";

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
  disabled?: boolean;
  /** The quiet name of the group it is in, over the first of them. */
  group?: string;
}

type Base = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange" | "value" | "children" | "type"> & {
  /** sm: a dense row · md · lg: touch */
  size?: ControlSize;
  /** The name screen readers say when no `Field` holds it. */
  label?: string;
  error?: boolean;
  testId?: string;
};

const textOf = (n: ReactNode): string => Children.toArray(n).map((x) => (typeof x === "string" || typeof x === "number" ? String(x) : isValidElement<{ children?: ReactNode }>(x) ? textOf(x.props.children) : "")).join("");

/** `<option>`s (and `<optgroup>`s) as data. */
function optionsOf(children: ReactNode, group?: string): SelectOption<string>[] {
  return Children.toArray(children).flatMap((x): SelectOption<string>[] => {
    if (!isValidElement<{ value?: string | number; disabled?: boolean; label?: string; children?: ReactNode }>(x)) return [];
    const p = x.props;
    if (x.type === Fragment) return optionsOf(p.children, group);
    if (x.type === "optgroup") return optionsOf(p.children, p.label);
    const label = textOf(p.children);
    return [{ value: String(p.value ?? label), label, disabled: p.disabled, group }];
  });
}

/** Rows of a list before it scrolls: the half says there is more. */
const ROWS = 9.5, ROW = { md: 34, lg: 48 }, PAD = 6;

interface Open { active: number; onActive: (i: number) => void; onPick: (i: number) => void }

/** The options, the same in what floats and in a sheet. */
function Rows({ id, options, chosen, active, onActive, onPick }: { id: string; options: readonly SelectOption<string | number>[]; chosen: number } & Open) {
  return options.map((o, i) => (
    <Fragment key={`${i} ${o.value}`}>
      {o.group && o.group !== options[i - 1]?.group && <div role="presentation" className={m.head}>{o.group}</div>}
      <div id={`${id}-${i}`} role="option" aria-selected={i === chosen} aria-disabled={o.disabled || undefined} data-value={String(o.value)} data-active={i === active || undefined} className={cx(m.item, s.row, i === chosen && m.one)}
        onPointerMove={() => i !== active && !o.disabled && onActive(i)} onClick={() => !o.disabled && onPick(i)}>
        <span className={m.words}>{o.label}</span>
        {i === chosen && <Icon name="check" className={m.tick} />}
      </div>
    </Fragment>
  ));
}

/** The one the keys have come to stays in sight; opened, the chosen one is in the middle. */
function useInSight(list: RefObject<HTMLElement | null>, active: number) {
  const opened = useRef(false);
  useLayoutEffect(() => {
    list.current?.querySelector("[data-active]")?.scrollIntoView({ block: opened.current ? "nearest" : "center" });
    opened.current = true;
  }, [active, list]);
}

function Floating({ style, opener, size, id, label, ...rows }: { style: CSSProperties; opener: RefObject<Element | null>; size: "md" | "lg"; label?: string } & Parameters<typeof Rows>[0]) {
  const [ground, list] = useGround("pop", { opener });
  useInSight(list, rows.active);
  return (
    <div ref={ground} id={id} role="listbox" aria-label={label} className={cx(m.menu, s.list, size === "lg" && m.lg)} style={style}
      // the focus stays on the field; a press here is not a press on what it was opened from
      onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onMouseDown={(e) => e.preventDefault()} onClick={(e) => e.stopPropagation()}>
      <Rows id={id} {...rows} />
    </div>
  );
}

function Sheet({ title, id, onClose, onKeyDown, ...rows }: { title: string; onClose: () => void; onKeyDown: (e: KeyboardEvent) => void } & Parameters<typeof Rows>[0]) {
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => list.current?.focus({ preventScroll: true }), []);
  useInSight(list, rows.active);
  return (
    <Modal sheet title={title} onClose={onClose}>
      <div ref={list} id={id} role="listbox" tabIndex={0} aria-label={title} aria-activedescendant={`${id}-${rows.active}`} className={cx(m.sheet, m.lg, s.list)} onKeyDown={onKeyDown}>
        <Rows id={id} {...rows} />
      </div>
    </Modal>
  );
}

/**
 * The one dropdown: the frame of every field, and our own list in what floats, as wide as the field at least; nine and a half
 * rows, then it scrolls, opened at the chosen one; upwards where there is no room under it. On a phone a sheet, on a tablet rows of 48.
 * The keys are the browser's: closed, ↑ ↓ Home End and the first letters change it in place, Enter and the space bar open it; open,
 * they move, Enter and Tab take, Esc leaves it as it was. With `options` the value keeps its type (a number stays a number); with
 * <option> children it is a string.
 */
export function Select<T extends string | number>(props: Base & { options: readonly SelectOption<T>[]; value: T; onChange: (value: T) => void; children?: never }): ReactNode;
export function Select(props: Base & { children: ReactNode; value: string | number; onChange: (value: string) => void; options?: never }): ReactNode;
export function Select<T extends string | number>({ size, label, id: givenId, error, testId, className, style, options: given, value, onChange, children, disabled, title, ...rest }: Base & { options?: readonly SelectOption<T>[]; value: T | string | number; onChange: (value: never) => void; children?: ReactNode }) {
  const ids = useFieldIds({ id: givenId, error });
  const id = useId(), device = useDevice(), phone = device === "phone", host = useFloatHost();
  const options: readonly SelectOption<string | number>[] = useMemo(() => given ?? optionsOf(children), [given, children]);
  const chosen = options.findIndex((o) => String(o.value) === String(value)), word = options[chosen]?.label ?? "";
  const longest = options.reduce((a, o) => (o.label.length > a.length ? o.label : a), "");
  const frame = useRef<HTMLSpanElement>(null), button = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState<number | null>(null);
  /** What the field is called: a sheet has it as its title. */
  const [name, setName] = useState("");
  const [letters] = useState(() => new FirstLetters());
  /** The space bar was a letter, or took an option: letting it go is no press on the field. */
  const spaceDone = useRef(false);
  const open = active !== null;
  const close = useCallback(() => setActive(null), []);
  const row = ROW[device === "laptop" ? "md" : "lg"], high = Math.min(options.length, ROWS) * row + PAD * (Math.min(options.length, ROWS) === ROWS ? 1 : 2);
  const { pos, place } = usePopover(frame, { open: open && !phone, onClose: close, inside: `[id="${id}"]`, match: true, need: high });
  const set = (i: number | null) => {
    if (i !== null && i !== chosen && options[i]) (onChange as (v: unknown) => void)(options[i].value);
  };
  const show = () => {
    place();
    // a browser that gives a pressed button no focus: the keys are the list's
    button.current?.focus({ preventScroll: true });
    setName(label ?? button.current?.labels[0]?.querySelector("[id$=-label]")?.textContent ?? title ?? "");
    setActive(Math.max(0, chosen));
  };
  const pick = (i: number | null) => {
    if (!phone) {
      close();
      return set(i);
    }
    // closed first, and its place in the history taken off: what is chosen may open another page
    flushSync(close);
    whenBack(() => set(i));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey) return;
    const letter = e.key.length === 1 && !e.altKey && (e.key !== " " || letters.going(e.timeStamp));
    if (e.key === " ") spaceDone.current = open || letter;
    if (!open && e.altKey && e.key === "ArrowDown") {
      e.preventDefault();
      return show();
    }
    if (open && !phone && e.key === "Escape") {
      // the list's own: what it stands in (a form that Esc closes) does not hear it
      e.stopPropagation();
      return close();
    }
    if (open && (e.key === "Enter" || e.key === "Tab" || (e.key === " " && !letter))) {
      if (e.key !== "Tab") e.preventDefault();
      return pick(active);
    }
    const to = letter ? letters.find(options, open ? active : chosen, e.key, e.timeStamp) : stepTo(options, open ? active : chosen, e.key);
    if (letter || to !== null) e.preventDefault();
    if (to !== null) return open ? setActive(to) : set(to);
  };
  const list = open && { id, options, chosen, active, onActive: setActive, onPick: pick };
  return (
    <>
      <span ref={frame} className={cx(frameClass(size), f.wrap, s.select, size && size !== "md" && s[size], className)} style={style} title={title}>
        <button
          {...rest}
          ref={button}
          type="button"
          role="combobox"
          aria-label={label}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          aria-activedescendant={open && !phone ? `${id}-${active}` : undefined}
          data-testid={testId}
          data-value={String(value)}
          disabled={disabled}
          {...ids}
          onClick={() => (open ? close() : show())}
          onKeyDown={onKeyDown}
          onKeyUp={(e) => {
            if (e.key === " " && spaceDone.current) e.preventDefault();
            spaceDone.current = false;
          }}
        >
          {/* as wide as its longest word: another one chosen moves nothing */}
          <span className={s.value} data-longest={longest}><span>{word}</span></span>
        </button>
        <Icon name="down" size="sm" />
      </span>
      {list && phone && <Sheet {...list} title={name} onClose={close} onKeyDown={onKeyDown} />}
      {list && !phone && pos && createPortal(
        <Floating {...list} opener={frame} label={name} size={device === "laptop" ? "md" : "lg"} style={{ ...popoverStyle(pos), maxHeight: Math.min(pos.maxHeight ?? Infinity, ROWS * row + PAD) }} />,
        host ?? document.body,
      )}
    </>
  );
}
