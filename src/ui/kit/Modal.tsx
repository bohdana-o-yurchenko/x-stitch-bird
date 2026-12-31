"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "./Button";
import { cx } from "./cx";
import { useDevice } from "./device";
import { useDialogGround } from "./dialogGround";
import { focusables } from "./focusables";
import { shouldCommit, useDrag } from "./gesture";
import { useFloatHost } from "./host";
import { Icon, type IconName } from "./Icon";
import { IconButton } from "./IconButton";
import { useLayer } from "./layers";
import { useGrowing } from "./motion";
import { useBackClose } from "./overlays";
import { useKitTexts } from "./texts";
import s from "./modal.module.css";

export interface ModalButton {
  label: string;
  primary?: boolean;
  /** The confirming button of a delete. */
  danger?: boolean;
  disabled?: boolean;
  /** Return false to keep the dialog open. None: it only closes. */
  onClick?: () => unknown;
  testId?: string;
}

/** An answer's id from its dialog's: the main one `-ok`, one that only closes `-cancel`; any other says its own. */
const answerId = (dialog: string | undefined, b: ModalButton) => (!dialog ? undefined : b.primary || b.danger ? `${dialog}-ok` : b.onClick ? undefined : `${dialog}-cancel`);

/** The open dialog's close: for a foot of its own (`ModalClose`) and what's inside. */
const CloseContext = createContext<() => void>(() => {});
/** Closes the dialog it is in, as Esc and ✕ do. */
export const useModalClose = () => useContext(CloseContext);
const SheetContext = createContext(false);

/** A dialog's Cancel / Close in a foot of its own: closes it as Esc does. */
export function ModalClose({ children, testId }: { children: ReactNode; testId?: string }) {
  const close = useModalClose();
  return <Button size={useContext(SheetContext) ? "lg" : undefined} onClick={close} testId={testId}>{children}</Button>;
}

export interface ModalProps {
  title: string;
  /** The sign of the button that opened it, on a round ground before the title. */
  icon?: IconName;
  /** Its ground: bad — it deletes (by itself with a `danger` button); warn — something may be lost. */
  tone?: "bad" | "warn";
  /** 400: one short question · none: 520 · mid 640 · wide 820: pictures, two columns · max 960: a drawing beside its fields. */
  narrow?: boolean;
  mid?: boolean;
  wide?: boolean;
  max?: boolean;
  /** As wide and as tall as the screen allows, always: a document beside a list. Goes with the PDF chart's and the colour dialog's lanes. */
  full?: boolean;
  /** A sheet on any device; phones and tablets have one by themselves. */
  sheet?: boolean;
  /** It waits for an answer: no ✕, and Esc and the page behind don't close it. */
  still?: boolean;
  /** A press on the page behind doesn't close it, nor take the focus out: a misclick would lose what was begun (sign in). ✕ and Esc do close it. */
  stays?: boolean;
  /** The title only for screen readers: the body has a head of its own (sign in). */
  hideTitle?: boolean;
  /** The title is a code, or starts with one ("DMC 321 Red"): pressed, it copies `code`. */
  titleCopy?: { code: string; label: string; onCopy: () => void };
  /** Right after the title: the "?" to the help. */
  titleExtra?: ReactNode;
  /** A form: Enter submits it. */
  onSubmit?: () => void;
  /** While something runs: Esc, the page behind and ✕ don't close it. */
  locked?: boolean;
  children: ReactNode;
  /** The answers, the main one last. None: no foot. */
  buttons?: ModalButton[];
  /** Quiet words at the foot's left. */
  note?: ReactNode;
  /** A foot of its own (`ModalFoot`), in place of `buttons`. */
  foot?: ReactNode;
  onClose: () => void;
  className?: string;
  testId?: string;
  /** More attributes on the dialog element (`data-no-shortcuts`…). */
  dialogProps?: Record<`data-${string}`, string | boolean | undefined>;
}

/**
 * The one dialog. Into <body>: opened from inside a card or a list row, it would be in their stacking context — the
 * cards after it and sticky bars drawn over it. What happens in it stays in it (React passes events up through a portal:
 * a click must not reach the row it was opened from, nor a press start dragging that row). ✕, Esc and a press on the
 * page behind (not with `stays`) close it; Tab stays inside; the focus goes in, and back where it was when it closes.
 *
 * On a phone and a tablet it is a sheet from the bottom, touch-sized; Android back closes it, and so does pulling it down by
 * its handle or its head (✕ does the same). An answer that only closes
 * is left out there (✕ does it), but not where something is deleted.
 *
 * The foot: `buttons` (a slow one — a Promise — spins, and all in the dialog waits), or a foot of its own (`foot`).
 */
export function Modal({ title, icon, tone, narrow, mid, wide, max, full, sheet: asSheet, still, stays, children, buttons, note, foot, onClose, titleCopy, titleExtra, hideTitle, onSubmit, locked, className, testId, dialogProps }: ModalProps) {
  const host = useFloatHost();
  const touch = useDevice() !== "laptop";
  const sheet = asSheet || touch;
  const texts = useKitTexts();
  const [pending, setPending] = useState<string | null>(null);
  const alive = useRef(true);
  const box = useRef<HTMLDivElement>(null);
  // read while it is drawn first: by its effects a field with autoFocus has already taken the focus
  const [before] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));
  useLayoutEffect(() => {
    if (!box.current?.contains(document.activeElement)) box.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, [before]);
  /** It closes by its owner, at once (a next dialog may open in its place); what is seen leaving is a still picture of it. */
  const ground = useDialogGround(box, sheet);
  const body = useRef<HTMLDivElement>(null);
  useGrowing(box, body);
  const close = onClose;
  const shut = still || locked || pending !== null;
  // Android back closes it (a sheet only: a laptop's dialog has no back)
  useBackClose(sheet && !still && !locked && !host, close);
  useLayer(!host, () => !shut && close());
  /** Pulled down by its top: it follows the finger, and goes on down from there, or back up. */
  const down = useDrag("y", {
    onStart: () => box.current && (box.current.style.transition = "none"),
    onMove: (dy) => box.current && (box.current.style.transform = shut || dy <= 0 ? "" : `translateY(${dy}px)`),
    onEnd: (dy, velocity) => {
      const el = box.current;
      if (!el) return;
      el.style.transition = "";
      if (!shut && velocity !== null && shouldCommit(dy, el.offsetHeight, velocity)) close();
      else el.style.transform = "";
    },
  });
  const pulled = sheet && !still ? down : undefined;
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  const trapTab = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !box.current) return;
    const all = focusables(box.current);
    if (!all.length) return e.preventDefault();
    const first = all[0]!, last = all[all.length - 1]!, now = document.activeElement;
    if (e.shiftKey && (now === first || now === box.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && now === last) {
      e.preventDefault();
      first.focus();
    }
  };
  const answer = async (b: ModalButton, button: HTMLElement) => {
    const r = b.onClick?.();
    if (!(r instanceof Promise)) return void (r !== false && close());
    // a slow action (saving, uploading): everything waits, the pressed one spins
    setPending(b.label);
    let ok: unknown = false;
    try {
      ok = await r;
    } finally {
      if (alive.current) setPending(null);
    }
    if (ok !== false) close();
    // it stays (nothing saved): the focus was lost while its button waited
    else requestAnimationFrame(() => button.isConnected && document.activeElement === document.body && button.focus());
  };
  const answers = buttons?.filter((b) => !sheet || b.onClick || b.primary || b.danger || buttons.some((x) => x.danger)) ?? [];
  const sign = tone ?? (buttons?.some((b) => b.danger) ? "bad" : undefined);
  const x = !still && <IconButton icon="x" size={sheet ? "lg" : "md"} label={texts.close} className={cx(s.close, hideTitle && s.corner)} onClick={close} disabled={shut} testId={testId && `${testId}-close`} />;
  const Box = onSubmit ? "form" : "div";
  const dialog = (
    <div ref={ground} className={cx(s.backdrop, sheet && s.fromBottom)} onPointerDown={(e) => e.target === e.currentTarget && !shut && !stays && close()} onMouseDown={(e) => stays && e.target === e.currentTarget && e.preventDefault()} onClick={stop} onDoubleClick={stop} onDragStart={stop}>
      <Box
        ref={box as React.RefObject<never>}
        tabIndex={-1}
        className={cx(s.modal, narrow && s.narrow, mid && s.mid, wide && s.wide, max && s.max, full && s.full, sheet && s.sheet, className)}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-dialog
        data-testid={testId}
        onKeyDown={trapTab}
        noValidate={onSubmit ? true : undefined}
        onSubmit={onSubmit && ((e: React.FormEvent) => {
          e.preventDefault();
          onSubmit();
        })}
        {...dialogProps}
      >
        {/* the handle: for a hand only, ✕ says the same */}
        {sheet && !still && <button type="button" className={s.grab} tabIndex={-1} aria-hidden {...pulled} onClick={() => !shut && close()}><i /></button>}
        {hideTitle ? x : (
          <header className={cx(s.head, pulled && s.pulled)} {...pulled}>
            {icon && <span className={cx(s.sign, sign && s[sign])} data-sign><Icon name={icon} size={sheet ? "lg" : "md"} /></span>}
            <h2>
              {titleCopy ? (
                <button type="button" className={s.copy} title={titleCopy.label} onClick={titleCopy.onCopy}>{titleCopy.code}<Icon name="copy" /></button>
              ) : title}
              {titleCopy && title.slice(titleCopy.code.length)}
            </h2>
            {titleExtra && <span className={s.extra}>{titleExtra}</span>}
            <span className={s.gap} />
            {x}
          </header>
        )}
        {/* the box scrolls, not the fieldset: one doesn't cut off what is in it */}
        <div ref={body} className={s.body}>
          <fieldset className={s.all} disabled={pending !== null}>{children}</fieldset>
        </div>
        {foot ?? ((answers.length > 0 || note) && (
          <ModalFoot>
            {note && <span className={s.note}>{note}</span>}
            {answers.map((b) => (
              <Button
                key={b.label}
                variant={b.danger ? "danger" : b.primary ? "primary" : undefined}
                size={sheet ? "lg" : undefined}
                autoFocus={b.danger}
                disabled={b.disabled || (pending !== null && pending !== b.label)}
                busy={pending === b.label}
                testId={b.testId ?? answerId(testId, b)}
                onClick={(e) => void answer(b, e.currentTarget)}
              >
                {b.label}
              </Button>
            ))}
          </ModalFoot>
        ))}
      </Box>
    </div>
  );
  const wrapped = <CloseContext.Provider value={close}><SheetContext.Provider value={sheet}>{dialog}</SheetContext.Provider></CloseContext.Provider>;
  return typeof document === "undefined" ? wrapped : createPortal(wrapped, host ?? document.body);
}

/** A dialog's foot of its own (`Modal foot={…}`): buttons to the right, as the usual foot. */
export function ModalFoot({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx(s.foot, className)}>{children}</div>;
}
