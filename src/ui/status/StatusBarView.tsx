"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { KeyIcon } from "../common/KeyIcon";
import { SyncStatus } from "../common/SyncStatus";
import { ConfirmDelete, cx, ui } from "../common/widgets";
import { Button } from "../kit";
import s from "./status.module.css";
import type { StatusBarVM, useAmbiguousStatus, useCurrentEntry, useSaveStatus } from "./useStatusBar";

/** Appears only when marks exist (SPEC §15.5: no footprint when unused). */
export function AmbiguousStatusView({ count, open, setOpen, confirm, setConfirm, next, clearAll }: ReturnType<typeof useAmbiguousStatus>) {
  const t = useTranslations("status");
  return (
    <span className={s.amb}>
      <button type="button" className={s.link} title={t("ambiguousNext")} onClick={next}>{t("ambiguous", { count })}</button>
      <button type="button" className={s.link} aria-label={t("ambiguousClear")} onClick={() => setOpen(!open)}>▾</button>
      {open && (
        <span className={s.pop}>
          <Button variant="dangerText" size="sm" onClick={() => { setOpen(false); setConfirm(true); }}>{t("ambiguousClear")}</Button>
        </span>
      )}
      {confirm && (
        <ConfirmDelete title={t("ambiguousClearTitle", { count })} confirm={t("ambiguousClearConfirm")} onConfirm={clearAll} onClose={() => setConfirm(false)}>
          <p className={ui.hint}>{t("ambiguousClearBody")}</p>
        </ConfirmDelete>
      )}
    </span>
  );
}

/** The active key entry — what the brush paints with. */
export function CurrentEntryView({ entry, autofill }: ReturnType<typeof useCurrentEntry>) {
  const t = useTranslations("status");
  if (!entry) return <span>{t("noEntry")}</span>;
  return (
    <span className={cx(s.entry, autofill && s.idle)} data-testid="status-entry" data-idle={autofill || undefined} title={autofill ? t("notUsedByAutofill") : undefined}>
      <KeyIcon slot={entry.slot} size={18} />
      <b>{entry.title}</b>
      <span className={s.entrySub}>{entry.sub}</span>
    </span>
  );
}

export function SaveStatusView({ text }: { text: NonNullable<ReturnType<typeof useSaveStatus>> }) {
  const t = useTranslations("status");
  return <span data-guide="saved" data-testid="save-status">{t(text)}</span>;
}

export function StatusBarView({ position, parts, underlayEditing, keys, w, h, current, ambiguous, saved }: StatusBarVM & { current: ReactNode; ambiguous: ReactNode; saved: ReactNode }) {
  const t = useTranslations("status");
  return (
    <div className={s.bar}>
      {current}
      <span>{position ? t.rich("position", { ...position, b: (c) => <b>{c}</b> }) : "—"}</span>
      <span className={s.cell}>{parts.join("  ·  ")}</span>
      <span className={s.spacer} />
      {ambiguous}
      {underlayEditing && <span className={s.hint}>{t("underlayHint", keys)}</span>}
      <span>{t("size", { w, h })}</span>
      {saved}
      <SyncStatus compact />
    </div>
  );
}
