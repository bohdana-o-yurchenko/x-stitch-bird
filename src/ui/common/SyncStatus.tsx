"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import type { Notice } from "@/core/sync/notice";
import type { Item } from "@/core/sync/rebase";
import type { Problem } from "@/core/sync/store";
import { accountSync, type AccountSync } from "@/editor/sync/account";
import type { SyncEngine, SyncEvent, SyncStatus as Status } from "@/editor/sync/engine";
import { useAccountUser } from "../account/useAccountUser";
import { Icon } from "./Icon";
import { Modal } from "./widgets";
import { showToast } from "./PageToast";
import { Button, IconButton, Menu, Popover, Progress, Tag, cx } from "../kit";
import { backfill, type BackfillState } from "@/editor/sync/backfill";
import s from "./sync.module.css";
import { applyUpdate, startOffline, updateReady, watchUpdate } from "../install/offline";

/*
 * The sync status (B68 §13.2): always in the bar, its slot there from the first paint and the same size in every state.
 * An icon; a word only when something needs a look (Offline, Not synced, N problems). A click: when it last synced,
 * what's waiting, Sync now, the Problems with their actions, Reset this device. Toasts tell the moments (§13.2).
 */

const NO_SYNC: AccountSync = { user: null, engine: null, onlineOnly: false, installed: false };

function useAccountSync(): AccountSync {
  return useSyncExternalStore(accountSync.subscribe, accountSync.get, () => NO_SYNC);
}

/** The records engine's state now (null: signed out, or not open yet) — for the editor's save word (§13.2). */
export function useSyncState(): Status["state"] | null {
  const { engine } = useAccountSync();
  return useStatus(engine)?.state ?? null;
}

/** The installed app's full download (B68 §15): its progress, and one toast when everything is here. */
function useBackfill(): BackfillState {
  const t = useTranslations("sync");
  const b = useSyncExternalStore(backfill.subscribe, backfill.get, backfill.get);
  const was = useRef(b.phase);
  useEffect(() => {
    if (b.phase === "done" && was.current === "running" && b.fetched > 0) showToast(t("backfillDone"));
    was.current = b.phase;
  }, [b.phase, b.fetched, t]);
  return b;
}
const downloading = (b: BackfillState) => (b.phase === "running" || b.phase === "paused") && b.total > 0 && b.done < b.total;

function useStatus(engine: SyncEngine | null): Status | null {
  const [, tick] = useState(0);
  useEffect(() => engine?.onStatus(() => tick((n) => n + 1)), [engine]);
  return engine ? engine.status() : null;
}

/** The catalogues' id prefixes, as their brands are said (no catalogue loaded for a toast — it's in every bar). */
const BRANDS: Record<string, string> = { dmc: "DMC", anchor: "Anchor", madeira: "Madeira", dimensions: "Dimensions", avrora: "Avrora", cxc: "CXC", bead: "Mill Hill", preciosa: "Preciosa" };

/** What an item is, said short: a colour's brand and number ("DMC 310"), else its id. */
function nameOf(kind: string, id: string, item?: Item | null): string {
  const ref = (item?.ref as string | undefined) ?? id.replace(/^[a-z]+:/, "").replace(/[@~].*$/, "");
  const [prefix, code] = ref.split(":") as [string, string | undefined];
  return code && BRANDS[prefix] ? `${BRANDS[prefix]} ${code.split("/")[0]}` : kind === "stash" ? ref : id;
}

/** `compact`: in the editor's status bar (its header has no room): a smaller button, the same states. */
export function SyncStatus({ compact }: { compact?: boolean } = {}) {
  const t = useTranslations("sync");
  // the service workers (B68 step C) are started from here: in every bar of the app
  useEffect(() => startOffline(), []);
  const user = useAccountUser();
  const { engine } = useAccountSync();
  const status = useStatus(engine);
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useSyncToasts(engine);
  const down = useBackfill();
  if (!user || !status) {
    return (
      <span className={cx(s.slot, compact && s.compact)} data-testid="sync-status" data-state="guest">
        <IconButton label={t("guest")} testId="sync-button" disabled={!user}>
          <Icon name="device" size={compact ? 14 : 17} />
        </IconButton>
      </span>
    );
  }
  const state = status.state;
  const icon = state === "offline" ? "cloudOff" : state === "attention" || state === "notSynced" ? "cloudAlert" : state === "syncing" || state === "loading" ? "cloudUp" : "cloudDone";
  const word = state === "offline" ? (status.pending ? t("offlineWaiting", { n: status.pending }) : t("offline"))
    : state === "notSynced" ? t("notSynced", { n: status.pending })
    : state === "attention" ? (status.stopped ? t(status.stopped === "session" ? "signInAgain" : "updateApp") : t("problemsN", { n: status.problems }))
    : null;
  const label = word ?? (downloading(down) ? t("downloading", { done: down.done, total: down.total }) : state === "syncing" ? t("syncing") : status.lastSynced ? t("syncedAt", { time: new Date(status.lastSynced).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }) : t("synced"));
  return (
    <span className={cx(s.slot, compact && s.compact)} data-testid="sync-status" data-state={state}>
      {word && <Tag tone={state === "attention" ? "danger" : "accent"} className={s.word} testId="sync-word">{word}</Tag>}
      <IconButton ref={anchor} label={label} testId="sync-button" onClick={() => setOpen((o) => !o)}>
        <Icon name={icon} size={compact ? 14 : 17} className={cx(state === "syncing" && s.syncing)} />
      </IconButton>
      {downloading(down) && <Progress size="sm" value={down.done} max={down.total} label={t("downloading", { done: down.done, total: down.total })} className={s.under} testId="backfill-bar" />}
      <Popover anchor={anchor} open={open} onClose={() => setOpen(false)} label={t("title")} testId="sync-panel">
        <SyncPanel engine={engine!} status={status} down={down} />
      </Popover>
    </span>
  );
}

function SyncPanel({ engine, status, down }: { engine: SyncEngine; status: Status; down: BackfillState }) {
  const t = useTranslations("sync");
  const tc = useTranslations("common");
  const [asking, setAsking] = useState<null | "reset" | number>(null);
  const problems = engine.problems();
  const update = useSyncExternalStore(watchUpdate, updateReady, () => false);
  const kinds = Object.entries(status.pendingByKind);
  return (
    <div className={s.panel}>
      <div className={s.row}>
        <h3>{t("title")}</h3>
        <Button size="sm" testId="sync-now" onClick={() => engine.wake()}>{t("syncNow")}</Button>
      </div>
      <p className={s.muted}>{status.lastSynced ? t("lastSynced", { when: new Date(status.lastSynced).toLocaleString() }) : t("neverSynced")}</p>
      {(status.stopped === "update_app" || update) && <Button size="sm" variant="primary" testId="sync-reload" onClick={() => applyUpdate()}>{t("reload")}</Button>}
      {down.phase !== "idle" && (
        <div className={s.device} data-testid="backfill" data-phase={down.phase}>
          <h3>{t("backfillTitle")}</h3>
          {downloading(down) && <Progress value={down.done} max={down.total} label={t("downloading", { done: down.done, total: down.total })} />}
          <p className={s.muted}>
            {down.phase === "running" ? t("backfillRunning", { done: down.done, total: down.total })
              : down.phase === "paused" ? t("backfillPaused", { done: down.done, total: down.total })
              : down.phase === "failed" ? t("backfillFailed", { n: down.failed })
              : t("backfillReady")}
          </p>
          {down.phase === "failed" && <Button size="sm" testId="backfill-retry" onClick={() => backfill.resume()}>{tc("tryAgain")}</Button>}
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
                <span>{t("problemLine", { what: nameOf(p.entry.kind, p.entry.id), why: t(`errors.${p.error}`) })}</span>
                <Menu label="⋯" title={t("problemActions")} items={[
                  { label: tc("tryAgain"), onClick: () => void engine.retryProblem(p.key!) },
                  { label: t("report"), onClick: () => void navigator.clipboard?.writeText(JSON.stringify(p)) },
                  { label: t("discard"), onClick: () => setAsking(p.key!) },
                ]} />
              </li>
            ))}
          </ul>
        </>
      )}
      <Button size="sm" variant="ghost" testId="sync-reset" onClick={() => setAsking("reset")}>{t("reset")}</Button>
      {asking === "reset" && (
        <Modal title={t("resetTitle")} narrow onClose={() => setAsking(null)} buttons={[{ label: tc("cancel") }, { label: t("resetConfirm"), danger: true, onClick: () => engine.reset() }]}>
          <p>{status.pending ? t("resetBodyWaiting", { n: status.pending }) : t("resetBody")}</p>
        </Modal>
      )}
      {typeof asking === "number" && (
        <Modal title={t("discardTitle")} narrow onClose={() => setAsking(null)} buttons={[{ label: tc("cancel") }, { label: t("discardConfirm"), danger: true, onClick: () => engine.discardProblem(asking) }]}>
          <p>{t("discardBody")}</p>
        </Modal>
      )}
    </div>
  );
}

/** The moments, as toasts (§13.2): a notice with its action, a change set aside, going offline, back online. */
function useSyncToasts(engine: SyncEngine | null) {
  const t = useTranslations("sync");
  // `noticed`: a toast that asks something (Keep theirs, Restore) was shown since going offline — the "back online"
  // word doesn't take its place
  const said = useRef({ offline: false, waiting: 0, noticed: false });
  useEffect(() => {
    if (!engine) return;
    const device = (id: string | null) => engine.deviceName(id) ?? t("anotherDevice");
    const put = (n: { id: string }, item: Item | null) => async () => {
      if (item) await engine.apply("stash", n.id, "stash.put", [item]);
    };
    const offEvents = engine.onEvent((e: SyncEvent) => {
      if (document.visibilityState === "hidden") return;
      if (e.type === "notice") {
        said.current.noticed = true;
        const n: Notice = e.notice, what = nameOf("stash", n.id, "theirs" in n ? n.theirs : null);
        if (n.kind === "overridden") showToast(t("overridden", { what, device: device(n.by) }), put(n, n.theirs), t("keepTheirs"));
        else if (n.kind === "deletedElsewhere") showToast(t("deletedElsewhere", { what, device: device(n.by) }), n.ours ? put(n, n.ours) : undefined, t("restore"));
        else if (n.kind === "deletedChanged") showToast(t("deletedChanged", { what, device: device(n.by) }), put(n, n.theirs), t("undoDelete"));
        else showToast(t("clamped", { what }));
      } else if (e.type === "problem") {
        const p: Problem = e.problem;
        showToast(t("problemLine", { what: nameOf(p.entry.kind, p.entry.id), why: t(`errors.${p.error}`) }));
      } else showToast(t(e.why === "session" ? "signInAgain" : "updateApp"));
    });
    const offStatus = engine.onStatus(() => {
      const st = engine.status();
      if (st.state === "offline" && !said.current.offline) {
        said.current = { offline: true, waiting: st.pending, noticed: false };
        showToast(accountSync.get().installed ? t("wentOffline") : t("wentOfflineTab"));
      } else if (st.state === "offline") said.current.waiting = Math.max(said.current.waiting, st.pending);
      else if (said.current.offline && st.state === "synced" && !st.pending) {
        if (said.current.waiting && !said.current.noticed) showToast(t("backOnline", { n: said.current.waiting }));
        said.current = { offline: false, waiting: 0, noticed: false };
      }
    });
    return () => {
      offEvents();
      offStatus();
    };
  }, [engine, t]);
}
