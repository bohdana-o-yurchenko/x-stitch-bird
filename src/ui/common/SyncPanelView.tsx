"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Problem } from "@/core/sync/store";
import type { SyncStatus as Status } from "@/editor/sync/engine";
import type { BackfillState } from "@/editor/sync/backfill";
import { DeviceRow } from "./DeviceRow";
import { HelpLink } from "./HelpLink";
import { Modal } from "./widgets";
import { Button, Card, Icon, iconButtonClass, Menu, Progress, Tag } from "../kit";
import { useFormat } from "./useFormat";
import { downloading, loadingLabel } from "./syncWords";
import s from "./sync.module.css";
import { mb } from "@/core/text/bytes";

/** Reset this device: read everything again from the account. */
export function ResetDialogView({ pending, onClose, onConfirm }: { pending: number; onClose: () => void; onConfirm: () => Promise<void> }) {
  const t = useTranslations("sync");
  const tc = useTranslations("common");
  return (
    <Modal title={t("resetTitle")} narrow onClose={onClose} testId="sync-reset-dialog" buttons={[{ label: tc("cancel") }, { label: t("resetConfirm"), danger: true, onClick: onConfirm }]}>
      <p>{pending ? t("resetBodyWaiting", { n: pending }) : t("resetBody")}</p>
    </Modal>
  );
}

/** Discard a change that wasn't applied. */
export function DiscardDialogView({ onClose, onConfirm }: { onClose: () => void; onConfirm: () => unknown }) {
  const t = useTranslations("sync");
  const tc = useTranslations("common");
  return (
    <Modal title={t("discardTitle")} narrow onClose={onClose} buttons={[{ label: tc("cancel") }, { label: t("discardConfirm"), danger: true, onClick: onConfirm }]}>
      <p>{t("discardBody")}</p>
    </Modal>
  );
}

/** The panel: when it last synced, what's waiting, Sync now (Try again when stuck), the problems with their actions, this device, the others. */
export function SyncPanelView({ status, down, panel, device, otherDevices, onAsk }: {
  status: Status;
  down: BackfillState;
  panel: {
    problems: readonly Problem[]; update: boolean; updating: boolean; reload: () => void; kinds: [string, number | undefined][]; stuck: boolean; wake: () => void;
    line: (p: Problem) => { text: string; action?: string; keep?: string };
    answer: (p: Problem) => void; keep: (p: Problem) => void; retry: (key: number) => void; discardNow: (key: number) => void; report: (p: Problem) => void;
    choosePictures: (how: "now" | "wifi" | "opened") => void; resumeDownload: () => void;
  };
  /** "This device", with the reset at its foot. */
  device: (footer: ReactNode) => ReactNode;
  otherDevices: ReactNode;
  onAsk: (what: "reset" | number) => void;
}) {
  const t = useTranslations("sync");
  const f = useFormat();
  const tc = useTranslations("common");
  const { problems, update, updating, reload, kinds, stuck } = panel;
  return (
    <div className={s.panel}>
      <div className={s.row}>
        <h3>{t("title")}<HelpLink to="offline#sync" /></h3>
        {!status.stopped && <Button size="sm" testId="sync-now" busy={status.state === "syncing"} onClick={panel.wake}>{stuck ? tc("tryAgain") : t("syncNow")}</Button>}
      </div>
      <p className={s.muted}>{status.lastSynced ? t("lastSynced", { when: f.date(status.lastSynced, "dateTime") }) : t("neverSynced")}</p>
      {status.loading && (
        <div className={s.device} data-testid="sync-loading">
          <h3>{t("loadingTitle")}</h3>
          <Progress value={status.loading.done} max={status.loading.total ?? 0} label={loadingLabel(t, status.loading)} />
          <p className={s.muted}>{status.loading.total ? t("loadingCount", { done: Math.min(status.loading.done, status.loading.total), total: status.loading.total }) : t("loadingStart")}</p>
        </div>
      )}
      {(status.stopped === "update_app" || update) && <Button size="sm" variant="primary" testId="sync-reload" busy={updating} onClick={reload}>{t("reload")}</Button>}
      {down.asking !== undefined && (
        <div className={s.device} data-testid="pictures-ask">
          <p>{t("picturesQuestion", { size: mb(down.asking) })}</p>
          <div className={s.row}>
            <Button size="sm" variant="primary" testId="pictures-now" onClick={() => panel.choosePictures("now")}>{t("picturesNow")}</Button>
            <Button size="sm" testId="pictures-wifi" onClick={() => panel.choosePictures("wifi")}>{t("picturesWifi")}</Button>
            <Button size="sm" testId="pictures-opened" onClick={() => panel.choosePictures("opened")}>{t("picturesOpened")}</Button>
          </div>
        </div>
      )}
      {!!down.noRoom && <p className={s.muted} data-testid="pictures-no-room">{t("noRoom", { n: down.noRoom })}</p>}
      {down.phase !== "idle" && (
        <div className={s.device} data-testid="backfill" data-phase={down.phase}>
          <h3>{t("backfillTitle")}</h3>
          {downloading(down) && <Progress value={down.done} max={down.total} label={t("downloading", { done: down.done, total: down.total })} />}
          <p className={s.muted}>
            {down.phase === "running" ? t("backfillRunning", { done: down.done, total: down.total })
              : down.phase === "paused" ? t("backfillPaused", { done: down.done, total: down.total })
              : down.phase === "failed" ? t(down.failed ? "backfillFailed" : "backfillFailedAny", { n: down.failed })
              : t("backfillReady")}
          </p>
          {down.phase === "failed" && <Button size="sm" testId="backfill-retry" onClick={panel.resumeDownload}>{tc("tryAgain")}</Button>}
        </div>
      )}
      {kinds.length > 0 && (
        <div className={s.kinds} data-testid="sync-waiting">
          {kinds.map(([k, n]) => <Tag key={k}>{t("waitingKind", { kind: t(`kinds.${k}`), n: n! })}</Tag>)}
        </div>
      )}
      {problems.length > 0 && (
        <>
          <h3>{t("problems")}</h3>
          <ul className={s.problems} data-testid="sync-problems">
            {problems.map((p) => (
              <li key={p.key} className={s.problem}>
                <span>{panel.line(p).text}</span>
                <Menu className={iconButtonClass({ size: "sm" })} label={<Icon name="dots" />} title={t("problemActions")} items={[
                  p.notice
                    ? { label: panel.line(p).action!, onClick: () => panel.answer(p) }
                    : { label: tc("tryAgain"), onClick: () => panel.retry(p.key!) },
                  { label: t("report"), onClick: () => panel.report(p) },
                  // dismissing a B2 or B4 loses nothing of what's here; a change that wasn't applied (B3) is asked about
                  p.notice?.kind === "overridden"
                    ? { label: panel.line(p).keep!, onClick: () => panel.keep(p) }
                    : p.notice && p.notice.kind !== "deletedElsewhere"
                    ? { label: t("keepDeleted"), onClick: () => panel.discardNow(p.key!) }
                    : { label: t("discard"), onClick: () => onAsk(p.key!) },
                ]} />
              </li>
            ))}
          </ul>
        </>
      )}
      <Card className={s.card}>
        {device(
          <div className={s.reset}>
            {/* it reads everything again from the account: not while offline */}
            <Button icon="download" size="sm" testId="sync-reset" disabled={status.state === "offline"} onClick={() => onAsk("reset")}>{t("reset")}</Button>
            <p className={s.muted} data-testid="sync-reset-hint">{t(status.state === "offline" ? "resetOffline" : "resetHint")}</p>
          </div>
        )}
      </Card>
      {otherDevices}
    </div>
  );
}

/** The account's other devices (when there are any): what each calls itself, when it last synced, what it holds back. */
export function OtherDevicesView({ devices, now }: { devices: { id: string; label: string; at: number | null; pending: number }[]; now: number }) {
  const t = useTranslations("sync");
  const f = useFormat();
  if (!devices.length) return null;
  return (
    <Card title={t("otherDevices")} flush testId="other-devices" className={s.card}>
      <ul className={s.devices}>
        {devices.map((d) => (
          <li key={d.id}>
            <DeviceRow name={d.label} label={d.at ? t("deviceSeen", { when: f.ago(Math.min(d.at, now), now) }) : t("deviceNever")}
              end={d.pending > 0 ? <Tag tone="accent">{t("deviceWaiting", { n: d.pending })}</Tag> : undefined} />
          </li>
        ))}
      </ul>
    </Card>
  );
}
