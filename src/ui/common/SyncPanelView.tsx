"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Problem } from "@/core/sync/store";
import type { SyncStatus as Status } from "@/editor/sync/engine";
import type { BackfillState } from "@/editor/sync/backfill";
import { DeviceRow } from "./DeviceRow";
import { HelpLink } from "./HelpLink";
import { Modal } from "./widgets";
import { Button, Icon, IconButton, Meter, Tag, useDevice } from "../kit";
import { useFormat } from "./useFormat";
import { deviceWords, downloading, loadingLabel } from "./syncWords";
import s from "./sync.module.css";
import { mb } from "@/core/text/bytes";

/** Reset this device: read everything again from the account. */
export function ResetDialogView({ pending, onClose, onConfirm }: { pending: number; onClose: () => void; onConfirm: () => Promise<void> }) {
  const t = useTranslations("sync");
  const tc = useTranslations("common");
  return (
    <Modal icon="download" title={t("resetTitle")} narrow onClose={onClose} testId="sync-reset-dialog" buttons={[{ label: tc("cancel") }, { label: t("resetConfirm"), danger: true, onClick: onConfirm }]}>
      <p>{pending ? t("resetBodyWaiting", { n: pending }) : t("resetBody")}</p>
    </Modal>
  );
}

/** Discard a change that wasn't applied. */
export function DiscardDialogView({ onClose, onConfirm }: { onClose: () => void; onConfirm: () => unknown }) {
  const t = useTranslations("sync");
  const tc = useTranslations("common");
  return (
    <Modal icon="trash" title={t("discardTitle")} narrow onClose={onClose} buttons={[{ label: tc("cancel") }, { label: t("discardConfirm"), danger: true, onClick: onConfirm }]}>
      <p>{t("discardBody")}</p>
    </Modal>
  );
}

type PanelLine = { text: string; now?: string; action?: string; keep?: string };

/** What went wrong, with its two ways out: the first keeps what is here, or puts it right. */
function ProblemRow({ p, size, line, panel, onAsk }: { p: Problem; size: "md" | "lg"; line: PanelLine; panel: PanelActions; onAsk: (key: number) => void }) {
  const t = useTranslations("sync");
  const tc = useTranslations("common");
  const kind = p.notice?.kind;
  return (
    <li>
      <p>{line.now ?? line.text}</p>
      <div className={s.out}>
        <div className={s.answers}>
          {kind === "overridden" ? (
            <>
              <Button size={size} onClick={() => panel.keep(p)}>{line.keep}</Button>
              <Button size={size} onClick={() => panel.answer(p)}>{line.action}</Button>
            </>
          ) : (
            <>
              {p.notice ? <Button size={size} icon={kind === "deletedElsewhere" ? "undo" : undefined} onClick={() => panel.answer(p)}>{line.action}</Button>
                : <Button size={size} icon="retry" onClick={() => panel.retry(p.key!)}>{tc("tryAgain")}</Button>}
              {/* leaving it deleted loses nothing of what's here; a change that wasn't applied (B3) is asked about */}
              {p.notice && kind !== "deletedElsewhere" ? <Button size={size} onClick={() => panel.discardNow(p.key!)}>{t("keepDeleted")}</Button>
                : <Button size={size} onClick={() => onAsk(p.key!)}>{t("discard")}</Button>}
            </>
          )}
        </div>
        <IconButton icon="copy" variant="quiet" size={size} label={t("report")} onClick={() => panel.report(p)} />
      </div>
    </li>
  );
}

interface PanelActions {
  answer: (p: Problem) => void; keep: (p: Problem) => void; retry: (key: number) => void; discardNow: (key: number) => void; report: (p: Problem) => void;
}

/**
 * The panel of the sync sign: when it last synced and the button for it, what is waiting, the problems with their answers,
 * what is being fetched, this device and the others. One column, a thin line between its parts; on a phone in a sheet,
 * which has the name.
 */
export function SyncPanelView({ status, down, panel, device, otherDevices, onAsk }: {
  status: Status;
  down: BackfillState;
  panel: PanelActions & {
    problems: readonly Problem[]; update: boolean; updating: boolean; reload: () => void; kinds: [string, number | undefined][]; stuck: boolean; wake: () => void;
    line: (p: Problem) => PanelLine;
    choosePictures: (how: "now" | "wifi" | "opened") => void; resumeDownload: () => void;
  };
  /** "This device". */
  device: ReactNode;
  otherDevices: ReactNode;
  onAsk: (what: "reset" | number) => void;
}) {
  const t = useTranslations("sync");
  const f = useFormat();
  const tc = useTranslations("common");
  const form = useDevice(), touch = form !== "laptop", size = touch ? "lg" : "md";
  const { problems, update, updating, reload, kinds, stuck } = panel;
  const fresh = status.stopped === "update_app" || update, offline = status.state === "offline";
  return (
    <div className={s.panel}>
      <div className={s.head}>
        <div>
          {form !== "phone" && <h3>{t("title")}<HelpLink to="offline#sync" /></h3>}
          <p className={s.quiet}>{status.lastSynced ? t("lastSynced", { when: f.isToday(status.lastSynced) ? t("todayAt", { time: f.date(status.lastSynced, "time") }) : f.moment(status.lastSynced) }) : t("neverSynced")}</p>
        </div>
        {!status.stopped && <Button size={size} icon={stuck ? "retry" : "sync"} testId="sync-now" busy={status.state === "syncing"} onClick={panel.wake}>{stuck ? tc("tryAgain") : t("syncNow")}</Button>}
      </div>
      {kinds.length > 0 && (
        <div className={s.kinds} data-testid="sync-waiting">
          {kinds.map(([k, n]) => <Tag key={k}>{t("waitingKind", { kind: t(`kinds.${k}`), n: n! })}</Tag>)}
        </div>
      )}
      {problems.length > 0 && (
        <div className={s.problems}>
          <h4>{t("problems")}</h4>
          <ul data-testid="sync-problems">
            {problems.map((p) => <ProblemRow key={p.key} p={p} size={size} line={panel.line(p)} panel={panel} onAsk={onAsk} />)}
          </ul>
        </div>
      )}
      {fresh && (
        <div className={s.block}>
          <p>{t("fresh")}.</p>
          <Button size={size} icon="retry" variant="primary" wide testId="sync-reload" busy={updating} onClick={reload}>{t("reload")}</Button>
        </div>
      )}
      {down.asking !== undefined && (
        <div className={s.block} data-testid="pictures-ask">
          <p>{t("picturesQuestion", { size: mb(down.asking) })}</p>
          <div className={s.ways}>
            <Button size={size} variant="primary" wide={touch} testId="pictures-now" onClick={() => panel.choosePictures("now")}>{t("picturesNow")}</Button>
            <Button size={size} wide={touch} testId="pictures-wifi" onClick={() => panel.choosePictures("wifi")}>{t("picturesWifi")}</Button>
            <Button size={size} wide={touch} testId="pictures-opened" onClick={() => panel.choosePictures("opened")}>{t("picturesOpened")}</Button>
          </div>
        </div>
      )}
      {status.loading && (
        <div className={s.block} data-testid="sync-loading">
          <h4>{t("loadingTitle")}</h4>
          <Meter progress value={status.loading.done} max={status.loading.total ?? 0} label={loadingLabel(t, status.loading)} />
          <p className={s.quiet}>{status.loading.total ? t("loadingCount", { done: Math.min(status.loading.done, status.loading.total), total: status.loading.total }) : t("loadingStart")}</p>
        </div>
      )}
      {!!down.noRoom && <p className={s.word} data-testid="pictures-no-room">{t("noRoom", { n: down.noRoom })}</p>}
      {down.phase !== "idle" && (
        <div className={s.block} data-testid="backfill" data-phase={down.phase}>
          <h4>{t("backfillTitle")}</h4>
          {downloading(down) && <Meter progress value={down.done} max={down.total} label={t("downloading", { done: down.done, total: down.total })} />}
          <div className={s.said}>
            <p className={s.quiet}>
              {down.phase === "running" ? t("backfillRunning", { done: down.done, total: down.total })
                : down.phase === "paused" ? t("backfillPaused", { done: down.done, total: down.total })
                : down.phase === "failed" ? t(down.failed ? "backfillFailed" : "backfillFailedAny", { n: down.failed })
                : t(down.noRoom ? "backfillRest" : "backfillReady")}
            </p>
            {down.phase === "failed" && <Button size={size} icon="retry" testId="backfill-retry" onClick={panel.resumeDownload}>{tc("tryAgain")}</Button>}
          </div>
        </div>
      )}
      <div className={s.part}>{device}</div>
      <div className={s.part}>
        <div className={s.reset} data-off={offline || undefined}>
          <span className={s.sign} aria-hidden><Icon name="download" /></span>
          <p className={s.quiet} data-testid="sync-reset-hint">{t(offline ? "resetOffline" : "resetHint")}</p>
          {/* it reads everything again from the account: not while offline */}
          <Button size={size} testId="sync-reset" disabled={offline} onClick={() => onAsk("reset")}>{t("reset")}</Button>
        </div>
      </div>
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
    <section className={s.part} data-testid="other-devices">
      <h4>{t("otherDevices")}</h4>
      <ul>
        {devices.map((d) => (
          <li key={d.id}>
            <DeviceRow name={deviceWords(d.label)} note={[d.at ? t("deviceSeen", { when: f.ago(Math.min(d.at, now), now) }) : t("deviceNever"), d.pending > 0 && t("deviceWaiting", { n: d.pending })].filter(Boolean).join(", ")} />
          </li>
        ))}
      </ul>
    </section>
  );
}
