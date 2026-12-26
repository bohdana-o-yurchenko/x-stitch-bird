"use client";

import type { ReactNode, RefObject } from "react";
import { useTranslations } from "next-intl";
import type { SyncStatus as Status } from "@/editor/sync/engine";
import type { BackfillState } from "@/editor/sync/backfill";
import type { OfflineCopy } from "../install/offline";
import { Modal } from "./widgets";
import { Button, cx, IconButton, type IconName, Meter, Popover } from "../kit";
import { downloading, loadingLabel, saving } from "./syncWords";
import s from "./sync.module.css";

/** The bar under the icon while the app is saved, the account is read in full (first, or after a reset), or the full download runs. */
export function SaveBarView({ copy, down, loading }: { copy: OfflineCopy; down: BackfillState | null; loading?: Status["loading"] }) {
  const t = useTranslations("sync");
  if (saving(copy)) {
    const label = t(copy.update ? "savingUpdate" : "savingApp", { done: copy.done, total: copy.total });
    return <Meter progress size="thin" value={copy.done} max={copy.total} label={label} className={s.under} testId="app-save-bar" />;
  }
  if (loading) return <Meter progress size="thin" value={loading.done} max={loading.total ?? 0} label={loadingLabel(t, loading)} className={s.under} testId="loading-bar" />;
  if (down && downloading(down)) return <Meter progress size="thin" value={down.done} max={down.total} label={t("downloading", { done: down.done, total: down.total })} className={s.under} testId="backfill-bar" />;
  return null;
}

/**
 * The sync status (B68 §13.2): one button, always clickable — an icon, grown into a pill with a word when something
 * needs a look. A click opens the panel (`panel`); dialogs the panel asks for are drawn outside it (`dialogs`).
 */
export function SyncBadgeView({ compact, guest, state, icon, word, label, slow, open, anchor, disabled, notice, saveBar, panel, dialogs, onToggle, onClosePanel }: {
  compact?: boolean;
  /** Signed out, or the engine isn't open yet. */
  guest: boolean;
  state: string;
  icon: IconName;
  word: string | null;
  label: string;
  slow: boolean;
  open: boolean;
  anchor: RefObject<HTMLButtonElement | null>;
  /** The guest's button is dead while signed out. */
  disabled: boolean;
  notice: ReactNode;
  saveBar: ReactNode;
  panel: ReactNode;
  dialogs: ReactNode;
  onToggle: () => void;
  onClosePanel: () => void;
}) {
  const t = useTranslations("sync");
  if (guest) {
    return (
      <span className={cx(s.slot, compact && s.compact)} data-testid="sync-status" data-state="guest">
        {notice}
        <IconButton icon="device" variant="quiet" size={compact ? "sm" : "md"} label={label} testId="sync-button" disabled={disabled} />
        {saveBar}
      </span>
    );
  }
  // the same button to a hand and a screen reader, whether it has a word or only its sign
  const button = { ref: anchor, size: compact ? "sm" : "md", testId: "sync-button", "aria-expanded": open, className: cx(slow && s.syncing), onClick: onToggle } as const;
  return (
    <span className={cx(s.slot, compact && s.compact)} data-testid="sync-status" data-state={state}>
      {notice}
      {word ? (
        <Button {...button} icon={icon} variant={state === "attention" || state === "notSynced" ? "dangerText" : "soft"} title={label} aria-label={label}><span data-testid="sync-word">{word}</span></Button>
      ) : (
        <IconButton {...button} icon={icon} variant="quiet" label={label} />
      )}
      {saveBar}
      <Popover anchor={anchor} open={open} onClose={onClosePanel} label={t("title")} testId="sync-panel">
        {panel}
      </Popover>
      {dialogs}
    </span>
  );
}

/** Another tab and a database upgrade (B69 L2): said over the page — nothing here saves until it's dealt with. */
export function DbNoticeView({ db }: { db: "ok" | "blocked" | "outdated" }) {
  const t = useTranslations("sync");
  if (db === "ok") return null;
  const outdated = db === "outdated";
  return (
    <Modal title={t(outdated ? "outdatedTitle" : "blockedTitle")} narrow icon="window" tone="warn" still onClose={() => {}} testId={`db-${db}`}
      buttons={outdated ? [{ label: t("reload"), primary: true, onClick: () => window.location.reload() }] : []}>
      <p>{t(outdated ? "outdatedBody" : "blockedBody")}</p>
    </Modal>
  );
}
