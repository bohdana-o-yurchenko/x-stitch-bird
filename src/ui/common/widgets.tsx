"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { PaletteSlot } from "@/core/pattern/palette";
import type { ChartView } from "@/render/chart";
import { drawKeyIcon } from "@/render/keyIcon";
import { useEditor, useEditorState, useKeyNames } from "../hooks/editor";
import { HelpLink } from "./HelpLink";
import { Icon } from "./Icon";
import s from "./common.module.css";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export interface ModalButton {
  label: string;
  primary?: boolean;
  /** The confirming button of a delete. */
  danger?: boolean;
  disabled?: boolean;
  /** Return false to keep the dialog open. */
  onClick?: () => unknown;
}

export function Modal({ title, wide, full, children, buttons, onClose, help }: { title: string; wide?: boolean; full?: boolean; children: ReactNode; buttons: ModalButton[]; onClose: () => void; /** a "?" by the title: the help at this question (HelpLink) */ help?: string }) {
  const [pending, setPending] = useState<string | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  /*
   * Into <body>, as the menus: opened from inside a card or a list row, it would be in their stacking context — the
   * cards after it and sticky bars drawn over it. What happens in it stays in it (React passes events up through a
   * portal: a click must not reach the row it was opened from, nor a press start dragging that row).
   */
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  const dialog = (
    <div className={s.backdrop} onPointerDown={(e) => e.target === e.currentTarget && onClose()} onClick={stop} onDoubleClick={stop} onDragStart={stop}>
      <div className={cx(s.modal, wide && s.wide, full && s.full)} role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}{help && <HelpLink to={help} />}</h2>
        <div className={s.modalBody}>{children}</div>
        <div className={s.modalFoot}>
          {buttons.map((b) => (
            <button
              key={b.label}
              type="button"
              className={cx(s.btn, b.primary && s.primary, b.danger && s.dangerBtn, pending === b.label && s.pending)}
              autoFocus={b.danger}
              disabled={b.disabled || pending !== null}
              aria-busy={pending === b.label || undefined}
              onClick={async () => {
                // a slow action (saving, uploading): every button waits, the pressed one spins
                const r = b.onClick?.();
                if (r instanceof Promise) {
                  setPending(b.label);
                  let ok: unknown;
                  try {
                    ok = await r;
                  } finally {
                    if (alive.current) setPending(null);
                  }
                  if (ok !== false) onClose();
                } else if (r !== false) onClose();
              }}
            >
              {pending === b.label && <span className={s.btnSpinner} aria-hidden="true" />}
              {b.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
  return typeof document === "undefined" ? dialog : createPortal(dialog, document.body);
}

/** The one delete button everywhere: a red bin. `label` says what it deletes (tooltip and screen readers). */
export function DeleteButton({ label, onClick, size = 17, testId }: { label: string; onClick: () => void; size?: number; testId?: string }) {
  return (
    <button type="button" className={cx(s.iconbtn, s.deleteBtn)} title={label} aria-label={label} data-testid={testId} onClick={(e) => { e.stopPropagation(); onClick(); }}>
      <Icon name="trash" size={size} />
    </button>
  );
}

/** Asks before deleting: the title names what goes, the body says what else happens. */
export function ConfirmDelete({ title, confirm, onConfirm, onClose, children }: { title: string; confirm: string; onConfirm: () => unknown; onClose: () => void; children: ReactNode }) {
  const t = useTranslations("dialogs");
  return (
    <Modal title={title} onClose={onClose} buttons={[{ label: t("cancel") }, { label: confirm, danger: true, onClick: onConfirm }]}>
      <div data-testid="confirm-delete" style={{ display: "contents" }}>{children}</div>
    </Modal>
  );
}

/** Colour sample: beads round, blends striped with their mix in the middle, combos thread + bead dot. */
export function Swatch({ entry }: { entry: ColorEntry | undefined }) {
  if (!entry) return <div className={s.swatch} />;
  if (entry.isCombo && entry.thread && entry.bead)
    return (
      <div className={s.swatch} style={{ background: entry.thread.hex }}>
        <div style={{ position: "absolute", inset: "22%", borderRadius: "50%", background: entry.bead.hex, border: "1px solid rgba(0,0,0,.4)" }} />
      </div>
    );
  if (entry.isBlend && entry.parts?.length) {
    const n = entry.parts.length;
    const bg = `linear-gradient(135deg,${entry.parts.map((p, i) => `${p.entry.hex} ${(i / n) * 100}% ${((i + 1) / n) * 100}%`).join(",")})`;
    return (
      <div className={s.swatch} style={{ background: bg }}>
        <div style={{ position: "absolute", inset: "25%", borderRadius: 3, background: entry.hex, border: "1px solid rgba(255,255,255,.6)" }} />
      </div>
    );
  }
  return <div className={cx(s.swatch, entry.kind === "bead" && s.bead)} style={{ background: entry.hex }} />;
}

/** Canvas icon of a key entry in the current chart view (SPEC §7.1). */
export function KeyIcon({ slot, size = 30, view }: { slot: PaletteSlot; size?: number; view?: ChartView }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ed = useEditor();
  const current = useEditorState((st) => st.view);
  const fabric = useEditorState((st) => st.doc.fabric);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = c.height = Math.round(size * dpr);
    const g = c.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawKeyIcon(g, slot, size, view ?? current, ed.theme, fabric);
  }, [slot, size, view, current, fabric, ed.theme]);
  return <canvas ref={ref} style={{ width: size, height: size, borderRadius: 5, border: "1px solid var(--edge)", flex: "none" }} />;
}

export function Toasts() {
  const toasts = useEditorState((st) => st.toasts);
  const t = useTranslations();
  const keys = useKeyNames();
  return (
    <div className={s.toasts} aria-live="polite">
      {toasts.map((x) => (
        <div key={x.id} className={s.toast}>
          {t.has(x.key) ? t(x.key, { ...keys, ...x.values } as never) : x.key}
        </div>
      ))}
    </div>
  );
}

/**
 * A menu entry: an action, a submenu (`items`), or "-" for a separator. `hint` is a second, muted line; `id`
 * names it for the quick-start guide (`data-guide="menu:<id>"`), which can open the menu on it.
 */
/** A menu entry, a separator, or a ready-made row (`node`) such as the theme switcher. */
/** `checked`: one of a choice (a ✓ by the one chosen; the menu is then a list of radios). */
export type MenuItem = { label: string; hint?: string; onClick?: () => void; disabled?: boolean; items?: MenuItem[]; id?: string; checked?: boolean; testId?: string } | { node: ReactNode; id: string } | "-";

type MenuPos = { top?: number; bottom?: number; left?: number; right?: number; maxHeight?: number };

/** `reveal`: ids of submenus to open, outermost first (the guide pointing at an option deep in the menu). */
function MenuList({ items, pos, onDone, testId, reveal }: { items: MenuItem[]; pos: MenuPos; onDone: () => void; testId?: string; reveal?: string[] }) {
  const [sub, setSub] = useState<{ index: number; pos: MenuPos } | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const revealKey = reveal?.join("/");
  const openSub = (index: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    // flyout to the right unless that would leave the screen
    setSub({ index, pos: r.right + 240 < window.innerWidth ? { top: r.top - 5, left: r.right + 2 } : { top: r.top - 5, right: window.innerWidth - r.left + 2 } });
  };
  const subItems = sub && items[sub.index];
  useLayoutEffect(() => {
    const id = reveal?.[0];
    const n = items.findIndex((i) => i !== "-" && !("node" in i) && i.id === id && i.items);
    const el = n >= 0 ? list.current?.querySelector<HTMLElement>(`[data-guide="menu:${id}"]`) : null;
    if (el) openSub(n, el);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealKey]);
  return (
    <>
      <div ref={list} className={s.menu} role="menu" data-testid={testId} style={{ position: "fixed", top: pos.top ?? "auto", bottom: pos.bottom ?? "auto", left: pos.left ?? "auto", right: pos.right ?? "auto", maxHeight: pos.maxHeight }}>
        {items.map((i, n) =>
          i === "-" ? (
            <hr key={n} className={s.menuSep} />
          ) : "node" in i ? (
            <div key={i.id} onPointerEnter={() => setSub(null)}>{i.node}</div>
          ) : (
            <button
              key={i.label}
              type="button"
              role={i.checked === undefined ? "menuitem" : "menuitemradio"}
              aria-checked={i.checked}
              data-testid={i.testId}
              aria-haspopup={i.items ? "menu" : undefined}
              aria-expanded={i.items ? sub?.index === n : undefined}
              disabled={i.disabled}
              data-guide={i.id && `menu:${i.id}`}
              className={cx(i.items && s.hasSub, sub?.index === n && s.subOpen)}
              onPointerEnter={(e) => (i.items ? openSub(n, e.currentTarget) : setSub(null))}
              onClick={(e) => {
                if (i.items) return openSub(n, e.currentTarget);
                onDone();
                i.onClick?.();
              }}
            >
              <span>{i.label}</span>
              {i.hint && <small>{i.hint}</small>}
            </button>
          ),
        )}
      </div>
      {sub && subItems && subItems !== "-" && "items" in subItems && subItems.items && <MenuList items={subItems.items} pos={sub.pos} onDone={onDone} reveal={reveal?.slice(1)} />}
    </>
  );
}

/**
 * Dropdown menu with optional submenus. Menus are rendered into <body> and positioned from the button, so
 * scrolling or clipped containers (like the header) can't hide them. Follows the button on scroll and resize;
 * closes on outside click or Esc.
 */
export function Dropdown({ label, title, items, className, reveal, testId }: { label: ReactNode; title?: string; className?: string; items: MenuItem[]; reveal?: string[] | null; testId?: string }) {
  const [pos, setPos] = useState<MenuPos | null>(null);
  /** Opened by the user; the guide can also hold it open (`reveal`), and then outside clicks don't close it. */
  const [manual, setManual] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const revealKey = reveal ? reveal.join("/") : null;
  const held = useRef(false);
  const open = !!pos && (manual || revealKey !== null);
  const place = () => {
    const r = button.current!.getBoundingClientRect();
    // open towards the side with more room — down, unless the button is low and there's more above
    const below = window.innerHeight - r.bottom, above = r.top;
    const v = below < 320 && above > below ? { bottom: window.innerHeight - r.top + 6, maxHeight: above - 16 } : { top: r.bottom + 6, maxHeight: below - 16 };
    setPos(r.left < window.innerWidth / 2 ? { ...v, left: r.left } : { ...v, right: window.innerWidth - r.right });
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setManual(false);
    const outside = (e: PointerEvent) => !held.current && !(e.target as Element).closest?.("[role=menu]") && !button.current?.contains(e.target as Node) && close();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", esc);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", esc);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);
  useLayoutEffect(() => {
    held.current = revealKey !== null;
    if (revealKey !== null) place();
  }, [revealKey]);
  const toggle = () => {
    if (open) return setManual(false);
    place();
    setManual(true);
  };
  return (
    <>
      <button ref={button} type="button" className={className ?? s.btn} title={title} aria-haspopup="menu" aria-expanded={open} onClick={toggle} data-testid={testId}>
        {label}
      </button>
      {open && pos && createPortal(<MenuList key={revealKey ?? ""} items={items} pos={pos} onDone={() => setManual(false)} reveal={reveal ?? undefined} />, document.body)}
    </>
  );
}

export { s as ui };
