"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal, flushSync } from "react-dom";
import { buttonClass } from "./Button";
import { cx } from "./cx";
import { useDevice } from "./device";
import { useGround } from "./ground";
import { useFloatHost } from "./host";
import { Icon, type IconName } from "./Icon";
import { iconButtonClass, iconsInRowClass } from "./IconButton";
import { Modal } from "./Modal";
import { whenBack } from "./overlays";
import { popoverStyle, usePopover, type PopoverPos } from "./usePopover";
import s from "./menu.module.css";

/**
 * A menu entry: an action, a submenu (`items`), "-" for a line, a group's `heading`, or a ready-made row (`node`, such as
 * the theme switcher). `icon`: the action's own sign; `hint`: a second, quiet line; `aside`: a quiet word at the right;
 * `id` names it for the quick-start guide (`data-guide="menu:<id>"`), which can open the menu on it. `checked`: one of a
 * choice (a ✓ by the one chosen; the menu is then a list of radios). `danger`: removes something; it stands last, after a
 * line.
 */
export type MenuItem =
  | { label: string; icon?: IconName; hint?: string; aside?: string; onClick?: () => void; disabled?: boolean; items?: MenuItem[]; id?: string; checked?: boolean; danger?: boolean; testId?: string }
  | { node: ReactNode; id: string }
  | { heading: string; id: string }
  | "-";
type Action = Extract<MenuItem, { label: string }>;

const ITEMS = ":scope > button[role^=menuitem]:not(:disabled)";

/** Moves the focus among a menu's items: ↑ ↓ Home End. */
function moveFocus(list: HTMLElement, key: string) {
  const items = [...list.querySelectorAll<HTMLElement>(ITEMS)];
  if (!items.length) return false;
  const i = items.indexOf(document.activeElement as HTMLElement), last = items.length - 1;
  const next = key === "ArrowDown" ? items[i === last ? 0 : i + 1] : key === "ArrowUp" ? items[i <= 0 ? last : i - 1] : key === "Home" ? items[0] : key === "End" ? items[last] : null;
  next?.focus();
  return !!next;
}

/** The rows of one list, the same in a menu and in a sheet. `onOver`: the pointer moved over it — not the list under a pointer that rests, as it grows. */
function Rows({ items, sub, one, onPick, onOver }: { items: readonly MenuItem[]; /** One of several: the chosen one is tinted. */ one?: boolean; /** Which submenu is open. */ sub?: number; onPick: (item: Action, at: number, el: HTMLElement, keys: boolean) => void; onOver?: (at: number | null, el: HTMLElement) => void }) {
  return items.map((i, n) =>
    i === "-" ? (
      <hr key={n} className={s.sep} />
    ) : "node" in i ? (
      <div key={i.id} className={s.own} onPointerMove={(e) => onOver?.(null, e.currentTarget)}>{i.node}</div>
    ) : "heading" in i ? (
      <div key={i.id} className={s.head} data-guide={`menu:${i.id}`} role="presentation">{i.heading}</div>
    ) : (
      <button
        key={`${n} ${i.label}`}
        type="button"
        role={i.checked === undefined ? "menuitem" : "menuitemradio"}
        aria-checked={i.checked}
        data-testid={i.testId}
        data-index={n}
        tabIndex={-1}
        aria-haspopup={i.items ? "menu" : undefined}
        aria-expanded={i.items ? sub === n : undefined}
        disabled={i.disabled}
        data-guide={i.id && `menu:${i.id}`}
        className={cx(s.item, i.danger && s.danger, one && i.checked && s.one)}
        onPointerMove={(e) => onOver?.(i.items ? n : null, e.currentTarget)}
        onClick={(e) => onPick(i, n, e.currentTarget, e.detail === 0)}
      >
        {i.icon && <Icon name={i.icon} />}
        <span className={s.words}>{i.label}{i.hint && <small>{i.hint}</small>}</span>
        {i.aside && <span className={s.aside}>{i.aside}</span>}
        {i.checked && <Icon name="check" className={s.tick} />}
        {i.items && <Icon name="right" size="sm" />}
      </button>
    ),
  );
}

/** `reveal`: ids of submenus to open, outermost first (the guide pointing at an option deep in the menu). */
function MenuList({ items, pos, onDone, opener, onBack, testId, reveal, focus, size, width, one }: { items: MenuItem[]; one?: boolean; pos: PopoverPos; onDone: (refocus: boolean) => void; /** It grows from it, and goes back into it. */ opener: RefObject<Element | null>; onBack?: () => void; testId?: string; reveal?: string[]; /** Where the focus goes as it opens. */ focus?: "first" | "list"; size?: "md" | "lg"; width?: number }) {
  const [sub, setSub] = useState<{ index: number; pos: PopoverPos; focus: boolean; line: HTMLElement } | null>(null);
  const [ground, listRef] = useGround("pop", { opener });
  const revealKey = reveal?.join("/");
  const openSub = (index: number, el: HTMLElement, focus = false) => {
    // where the line is once the list has grown (its own place has no transform in it)
    const list = listRef.current!, left = list.offsetLeft + list.clientLeft + el.offsetLeft;
    const r = { top: list.offsetTop + list.clientTop + el.offsetTop - list.scrollTop, left, right: left + el.offsetWidth };
    // to the right unless that would leave the screen
    setSub({ index, focus, line: el, pos: r.right + 260 < window.innerWidth ? { top: r.top - 6, left: r.right + 2 } : { top: r.top - 6, right: window.innerWidth - r.left + 2 } });
  };
  const subItems = sub && items[sub.index];
  useLayoutEffect(() => {
    const id = reveal?.[0];
    const n = items.findIndex((i) => typeof i === "object" && "label" in i && i.id === id && i.items);
    const el = n >= 0 ? listRef.current?.querySelector<HTMLElement>(`[data-guide="menu:${id}"]`) : null;
    if (el) openSub(n, el);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealKey]);
  useLayoutEffect(() => {
    if (focus) (focus === "first" ? listRef.current?.querySelector<HTMLElement>(':scope > [aria-checked="true"]') ?? listRef.current?.querySelector<HTMLElement>(ITEMS) : listRef.current)?.focus({ preventScroll: true });
  }, [focus, listRef]);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = e.target as HTMLElement;
    if (at !== listRef.current && !at.matches("button[role^=menuitem]")) return; // a row of its own (theme, language)
    if (moveFocus(listRef.current!, e.key)) return e.preventDefault();
    if (e.key === "ArrowRight" && at.getAttribute("aria-haspopup")) {
      e.preventDefault();
      openSub(Number(at.dataset.index), at, true);
    } else if (e.key === "ArrowLeft" && onBack) {
      e.preventDefault();
      e.stopPropagation();
      onBack();
    } else if (e.key === "Tab") onDone(true); // Tab goes on from the button
  };
  return (
    <>
      <div ref={ground} tabIndex={-1} className={cx(s.menu, size === "lg" && s.lg)} role="menu" data-testid={testId} style={{ ...popoverStyle(pos), ...(width && { width, maxWidth: "calc(100vw - 16px)" }) }} onKeyDown={onKeyDown}>
        <Rows items={items} one={one} sub={sub?.index} onOver={(n, el) => n !== (sub?.index ?? null) && (n === null ? setSub(null) : openSub(n, el))} onPick={(i, n, el, keys) => {
          if (i.items) return openSub(n, el, keys);
          onDone(true);
          i.onClick?.();
        }} />
      </div>
      {sub && subItems && typeof subItems === "object" && "items" in subItems && subItems.items && (
        <MenuList
          items={subItems.items}
          pos={sub.pos}
          opener={{ current: sub.line }}
          key={sub.index}
          onDone={onDone}
          focus={sub.focus ? "first" : undefined}
          onBack={() => {
            const at = listRef.current?.querySelector<HTMLElement>(`[data-index="${sub.index}"]`);
            setSub(null);
            at?.focus();
          }}
          reveal={reveal?.slice(1)}
          size={size}
        />
      )}
    </>
  );
}

/** The same list on a phone (and of a row held on touch, SwipeRow): a sheet with the thing's name. A submenu's items stand under its name: nothing opens over a sheet. */
export function MenuSheet({ title, icon, top, items, one, onDone, testId }: { title: string; one?: boolean; icon?: IconName; top?: ReactNode; items: MenuItem[]; onDone: () => void; testId?: string }) {
  const list = useRef<HTMLDivElement>(null);
  const flat = items.flatMap<MenuItem>((i) => (typeof i === "object" && "items" in i && i.items ? [{ heading: i.label, id: i.id ?? i.label }, ...i.items] : [i]));
  return (
    <Modal sheet title={title} icon={icon} onClose={onDone}>
      {top}
      <div ref={list} className={cx(s.sheet, s.lg)} role="menu" aria-label={title} data-testid={testId} onKeyDown={(e) => {
        if ((e.target as Element).matches("button[role^=menuitem]") && moveFocus(list.current!, e.key)) e.preventDefault();
      }}>
        <Rows items={flat} one={one} onPick={(i) => {
          // closed first, and its place in the history taken off: the item may open a page, a file or a sheet of its own
          flushSync(onDone);
          whenBack(() => i.onClick?.());
        }} />
      </div>
    </Modal>
  );
}

export interface MenuProps {
  label: ReactNode;
  /** The button's name, where its label is a sign (⋯). */
  name?: string;
  title?: string;
  /** The button's look (`buttonClass()`, `iconButtonClass()`…). */
  className?: string;
  items: MenuItem[];
  /** On a phone: the sheet's title — what the menu is about ("Sampler 2"). None: the button's name. */
  of?: string;
  /** …and its sign, on a round ground before it. */
  sign?: IconName;
  /** As wide as its button at least: a field that opens its choices. */
  match?: boolean;
  /** One with rows of its own (the theme, who is signed in): as wide as this, whatever is in it. */
  width?: number;
  /** On a phone: over the items, what is good to know about it. */
  top?: ReactNode;
  reveal?: string[] | null;
  testId?: string;
  menuTestId?: string;
  /** A right-click or long press on the button's row (`tr`, `[data-row]`) opens it too. */
  context?: boolean;
  disabled?: boolean;
}

/**
 * The one menu: a button that opens a list of actions, with optional submenus. Into <body>, by the button, so scrolling or
 * clipped containers (like the header) can't hide it; it follows the button on scroll and resize; a press outside or Esc
 * closes it. Keyboard: Enter / ↓ open it on the first item, ↑ ↓ Home End move, → opens a submenu, ← goes back, Esc closes
 * and returns to the button. On a tablet its items are touch-sized; on a phone it is a sheet.
 */
export function Menu({ label, title, items, className, of, top, reveal, testId, menuTestId, context, name, disabled, sign, match, width }: MenuProps) {
  /** Opened by the user; the guide can also hold it open (`reveal`), and then outside clicks don't close it. */
  const [manual, setManual] = useState<false | "pointer" | "keys">(false);
  const device = useDevice(), phone = device === "phone";
  const button = useRef<HTMLButtonElement>(null);
  const host = useFloatHost();
  const revealKey = reveal ? reveal.join("/") : null;
  const open = !!manual || revealKey !== null;
  const close = useCallback(() => setManual(false), []);
  const done = (refocus: boolean) => {
    setManual(false);
    if (refocus) button.current?.focus({ preventScroll: true });
  };
  const { pos, place } = usePopover(button, { open: open && !phone, onClose: close, onEscape: () => done(true), inside: "[role=menu]", match, hold: revealKey !== null });
  useLayoutEffect(() => {
    if (revealKey !== null) place();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealKey]);
  const openAs = (how: "pointer" | "keys") => {
    place();
    setManual(how);
  };
  useEffect(() => {
    const row = context ? button.current?.closest<HTMLElement>("tr, [data-row]") : null;
    if (!row) return;
    const onContext = (e: MouseEvent) => {
      // a field or a link keeps the browser's own menu
      if ((e.target as Element).closest("input, textarea, [role=combobox], a, [contenteditable=true]")) return;
      e.preventDefault();
      place();
      setManual("pointer");
    };
    row.addEventListener("contextmenu", onContext);
    return () => row.removeEventListener("contextmenu", onContext);
  }, [context, place]);
  return (
    <>
      <button
        ref={button}
        type="button"
        disabled={disabled}
        className={className ?? buttonClass()}
        title={title}
        aria-label={name}
        aria-haspopup={phone ? "dialog" : "menu"}
        aria-expanded={open}
        data-testid={testId}
        onClick={(e) => (open ? setManual(false) : openAs(e.detail === 0 ? "keys" : "pointer"))}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" || open) return;
          e.preventDefault();
          openAs("keys");
        }}
      >
        {label}
      </button>
      {phone && open && <MenuSheet icon={sign} title={of ?? name ?? title ?? (typeof label === "string" ? label : "")} top={top} items={items} one={match} onDone={close} testId={menuTestId} />}
      {open && !phone && pos && createPortal(
        <MenuList key={revealKey ?? ""} items={items} pos={pos} onDone={done} opener={button} testId={menuTestId} reveal={reveal ?? undefined} focus={manual === "keys" ? "first" : manual ? "list" : undefined} size={device === "tablet" ? "lg" : "md"} width={width} one={match} />,
        host ?? document.body,
      )}
    </>
  );
}

/**
 * ⋯ — everything else that can be done with one thing. `label`: the button's name and hint ("More for Sampler 2"); `of`:
 * the thing's own name, a phone's sheet has it as its title. The items come from the thing's hook. `row`: in a row of a
 * `Table actions` (or of any `[data-row]` with a free strip at its right) — it comes with the pointer or the focus, only its
 * sign turns dark, and a right-click or a long press on the row opens the same menu. No items: no button.
 */
export function MoreMenu({ label, of, row, items, className, ...rest }: { label: string; of?: string; row?: boolean } & Pick<MenuProps, "items" | "top" | "testId" | "menuTestId" | "className">) {
  const touch = useDevice() !== "laptop";
  if (!items.length) return null;
  return <Menu {...rest} context={row} of={of} className={cx(iconButtonClass({ size: touch ? "lg" : "sm" }), row && iconsInRowClass, row && s.inRow, className)} title={label} name={label} label={<Icon name="dots" />} items={items} />;
}
