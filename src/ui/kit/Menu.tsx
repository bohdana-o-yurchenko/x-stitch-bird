"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { buttonClass } from "./Button";
import { cx } from "./cx";
import { motion, usePresence } from "./motion";
import { popoverStyle, usePopover, type PopoverPos } from "./usePopover";
import s from "./menu.module.css";

/**
 * A menu entry: an action, a submenu (`items`), "-" for a separator, a group's `heading`, or a ready-made row (`node`,
 * such as the theme switcher). `hint` is a second, muted line, `aside` a muted word at the right; `id` names it for the quick-start guide
 * (`data-guide="menu:<id>"`), which can open the menu on it. `checked`: one of a choice (a ✓ by the one chosen; the
 * menu is then a list of radios). `danger`: removes something.
 */
export type MenuItem =
  | { label: string; hint?: string; aside?: string; onClick?: () => void; disabled?: boolean; items?: MenuItem[]; id?: string; checked?: boolean; danger?: boolean; testId?: string }
  | { node: ReactNode; id: string }
  | { heading: string; id: string }
  | "-";

const ITEMS = ":scope > button[role^=menuitem]:not(:disabled)";

/** Moves the focus among a menu's items: ↑ ↓ Home End. */
function moveFocus(list: HTMLElement, key: string) {
  const items = [...list.querySelectorAll<HTMLElement>(ITEMS)];
  if (!items.length) return false;
  const i = items.indexOf(document.activeElement as HTMLElement);
  const next = key === "ArrowDown" ? items[(i + 1) % items.length] : key === "ArrowUp" ? items[(i - 1 + items.length) % items.length] : key === "Home" ? items[0] : key === "End" ? items[items.length - 1] : null;
  next?.focus();
  return !!next;
}

/** `reveal`: ids of submenus to open, outermost first (the guide pointing at an option deep in the menu). */
function MenuList({ items, pos, onDone, onBack, testId, reveal, focusFirst, leaving, size }: { items: MenuItem[]; pos: PopoverPos; onDone: (refocus: boolean) => void; onBack?: () => void; testId?: string; reveal?: string[]; focusFirst?: boolean; leaving?: boolean; size?: "md" | "lg" }) {
  const [sub, setSub] = useState<{ index: number; pos: PopoverPos; focus: boolean } | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const revealKey = reveal?.join("/");
  const openSub = (index: number, el: HTMLElement, focus = false) => {
    const r = el.getBoundingClientRect();
    // flyout to the right unless that would leave the screen
    setSub({ index, focus, pos: r.right + 240 < window.innerWidth ? { top: r.top - 5, left: r.right + 2 } : { top: r.top - 5, right: window.innerWidth - r.left + 2 } });
  };
  const subItems = sub && items[sub.index];
  useLayoutEffect(() => {
    const id = reveal?.[0];
    const n = items.findIndex((i) => typeof i === "object" && "label" in i && i.id === id && i.items);
    const el = n >= 0 ? list.current?.querySelector<HTMLElement>(`[data-guide="menu:${id}"]`) : null;
    if (el) openSub(n, el);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealKey]);
  useLayoutEffect(() => {
    if (focusFirst) list.current?.querySelector<HTMLElement>(ITEMS)?.focus();
  }, [focusFirst]);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target instanceof HTMLElement && !e.target.matches("button[role^=menuitem]")) return; // a row of its own (theme, language)
    if (moveFocus(list.current!, e.key)) return e.preventDefault();
    const at = (e.target as HTMLElement).closest<HTMLElement>("button");
    if (e.key === "ArrowRight" && at?.getAttribute("aria-haspopup")) {
      e.preventDefault();
      openSub(Number(at.dataset.index), at, true);
    } else if (e.key === "ArrowLeft" && onBack) {
      e.preventDefault();
      e.stopPropagation();
      onBack();
    } else if (e.key === "Tab") onDone(false);
  };
  return (
    <>
      <div ref={list} className={cx(s.menu, size === "lg" && s.lg, leaving ? motion.popOut : motion.popIn)} role="menu" data-testid={leaving ? undefined : testId} style={popoverStyle(pos)} onKeyDown={onKeyDown} inert={leaving || undefined} aria-hidden={leaving || undefined}>
        {items.map((i, n) =>
          i === "-" ? (
            <hr key={n} className={s.sep} />
          ) : "node" in i ? (
            <div key={i.id} onPointerEnter={() => setSub(null)}>{i.node}</div>
          ) : "heading" in i ? (
            <div key={i.id} className={s.head} data-guide={`menu:${i.id}`} role="presentation">{i.heading}</div>
          ) : (
            <button
              key={i.label}
              type="button"
              role={i.checked === undefined ? "menuitem" : "menuitemradio"}
              aria-checked={i.checked}
              data-testid={i.testId}
              data-index={n}
              tabIndex={-1}
              aria-haspopup={i.items ? "menu" : undefined}
              aria-expanded={i.items ? sub?.index === n : undefined}
              disabled={i.disabled}
              data-guide={i.id && `menu:${i.id}`}
              className={cx(i.items && s.hasSub, sub?.index === n && s.subOpen, i.danger && s.danger)}
              onPointerEnter={(e) => (i.items ? openSub(n, e.currentTarget) : setSub(null))}
              onClick={(e) => {
                if (i.items) return openSub(n, e.currentTarget, e.detail === 0);
                onDone(true);
                i.onClick?.();
              }}
            >
              <span>{i.label}</span>
              {i.aside && <span className={s.aside}>{i.aside}</span>}
              {i.hint && <small>{i.hint}</small>}
            </button>
          ),
        )}
      </div>
      {sub && subItems && typeof subItems === "object" && "items" in subItems && subItems.items && (
        <MenuList
          items={subItems.items}
          pos={sub.pos}
          onDone={onDone}
          focusFirst={sub.focus}
          onBack={() => {
            const at = list.current?.querySelector<HTMLElement>(`[data-index="${sub.index}"]`);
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

/**
 * The one menu (B64): a button that opens a list of actions, with optional submenus. Rendered into <body> and
 * positioned from the button, so scrolling or clipped containers (like the header) can't hide it; follows the button on
 * scroll and resize; closes on outside click or Esc. Keyboard: Enter / ↓ open it on the first item, ↑ ↓ Home End move,
 * → opens a submenu, ← goes back, Esc closes and returns to the button.
 *
 * `className`: the button's look (`buttonClass()`, `iconButtonClass({ kind: "more" })`…). `context`: a right-click or long
 * press on the button's row (`tr`, `[data-row]`) opens it too.
 */
export function Menu({ label, title, items, className, reveal, testId, menuTestId, size, context, name }: { label: ReactNode; /** The button's name, where its label is a sign (⋯). */ name?: string; title?: string; className?: string; items: MenuItem[]; reveal?: string[] | null; testId?: string; menuTestId?: string; /** lg: every item a touch target. */ size?: "md" | "lg"; context?: boolean }) {
  /** Opened by the user; the guide can also hold it open (`reveal`), and then outside clicks don't close it. */
  const [manual, setManual] = useState<false | "pointer" | "keys">(false);
  const button = useRef<HTMLButtonElement>(null);
  const revealKey = reveal ? reveal.join("/") : null;
  const open = !!manual || revealKey !== null;
  const close = useCallback(() => setManual(false), []);
  const { pos, place } = usePopover(button, { open, onClose: close, inside: "[role=menu]", hold: revealKey !== null });
  const { shown, leaving } = usePresence(open);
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
      if ((e.target as Element).closest("input, textarea, select, a, [contenteditable=true]")) return;
      e.preventDefault();
      place();
      setManual("pointer");
    };
    row.addEventListener("contextmenu", onContext);
    return () => row.removeEventListener("contextmenu", onContext);
  }, [context, place]);
  const done = (refocus: boolean) => {
    setManual(false);
    if (refocus) button.current?.focus({ preventScroll: true });
  };
  return (
    <>
      <button
        ref={button}
        type="button"
        className={className ?? buttonClass()}
        title={title}
        aria-label={name}
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid={testId}
        onClick={(e) => (open ? setManual(false) : openAs(e.detail === 0 ? "keys" : "pointer"))}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            openAs("keys");
          } else if (e.key === "Escape" && open) done(true);
        }}
      >
        {label}
      </button>
      {shown && pos && createPortal(
        <div onKeyDown={(e) => e.key === "Escape" && done(true)} style={{ display: "contents" }}>
          <MenuList key={revealKey ?? ""} items={items} pos={pos} onDone={done} testId={menuTestId} reveal={reveal ?? undefined} focusFirst={manual === "keys"} leaving={leaving} size={size} />
        </div>,
        document.body,
      )}
    </>
  );
}
