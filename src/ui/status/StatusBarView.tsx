"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { KeyIcon } from "../common/KeyIcon";
import { ConfirmDelete, ui } from "../common/widgets";
import { Button, cx, Icon, iconButtonClass, Menu } from "../kit";
import s from "./status.module.css";
import type { StatusBarVM, useAmbiguousStatus, useCurrentEntry, useSaveStatus } from "./useStatusBar";

/** Appears only when marks exist (SPEC §15.5: no footprint when unused). */
export function AmbiguousStatusView({ count, confirm, setConfirm, next, clearAll }: ReturnType<typeof useAmbiguousStatus>) {
  const t = useTranslations("status");
  return (
    <span className={s.unsure}>
      <Button variant="bare" size="sm" tight title={t("ambiguousNext")} onClick={next}>
        <span className={s.flag}><Icon name="flag" size="sm" />{t("ambiguous", { count })}</span>
      </Button>
      <Menu className={iconButtonClass({ size: "sm", variant: "quiet" })} name={t("ambiguousClear")} title={t("ambiguousClear")} label={<Icon name="down" size="sm" />}
        items={[{ label: t("ambiguousClear"), danger: true, onClick: () => setConfirm(true) }]} />
      {confirm && (
        <ConfirmDelete title={t("ambiguousClearTitle", { count })} confirm={t("ambiguousClearConfirm")} onConfirm={clearAll} onClose={() => setConfirm(false)}>
          <p className={ui.hint}>{t("ambiguousClearBody")}</p>
        </ConfirmDelete>
      )}
    </span>
  );
}

/** The active key entry — what the brush paints with: its code; in full while the side panel is hidden. */
export function CurrentEntryView({ entry, autofill, full }: ReturnType<typeof useCurrentEntry>) {
  const t = useTranslations("status");
  return (
    <span className={cx(s.entry, full && s.full, autofill && s.idle)} data-testid="status-entry" data-idle={autofill || undefined}
      title={autofill ? t("notUsedByAutofill") : entry ? `${entry.title} · ${entry.sub}` : undefined}>
      {entry ? <KeyIcon slot={entry.slot} size={20} /> : <span className={s.none} />}
      <b>{entry ? entry.title : t("noEntry")}</b>
      {full && entry && <span className={s.entrySub}>{entry.sub.replaceAll(" · ", ", ")}</span>}
    </span>
  );
}

const PROBLEMS: readonly string[] = ["accountFull", "tooBig"];

export function SaveStatusView({ text }: { text: NonNullable<ReturnType<typeof useSaveStatus>> }) {
  const t = useTranslations("status");
  const problem = PROBLEMS.includes(text);
  return (
    <span className={cx(s.saved, problem && s.problem)} data-guide="saved" data-testid="save-status" title={problem ? t(`${text}Long`) : undefined}>
      {text === "savedAccount" && <Icon name="check" size="sm" />}
      {problem && <Icon name="warn" size="sm" />}
      {t(text)}
    </span>
  );
}

export function StatusBarView({ position, parts, underlayEditing, keys, w, h, current, ambiguous, saved }: StatusBarVM & { current: ReactNode; ambiguous: ReactNode; saved: ReactNode }) {
  const t = useTranslations("status");
  return (
    <div className={s.bar} data-testid="status-bar">
      {!underlayEditing && (
        <>
          {current}
          <span className={s.divider} />
        </>
      )}
      <span className={s.position}>{t.rich("position", { col: position?.col ?? "—", row: position?.row ?? "—", b: (c) => <b>{c}</b> })}</span>
      <span className={s.cell} title={parts.join("; ")}>{parts.join("; ")}</span>
      <span className={s.spacer} />
      {ambiguous}
      {underlayEditing && <span className={s.hint} title={t("underlayHintLong", keys)}>{t("underlayHint")}</span>}
      <span>{t("size", { w, h })}</span>
      {saved}
    </div>
  );
}
