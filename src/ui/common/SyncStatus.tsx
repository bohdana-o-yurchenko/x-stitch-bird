"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { useFormat } from "./useFormat";
import type { Item } from "@/core/sync/rebase";
import type { Problem } from "@/core/sync/store";
import { accountSync, type AccountSync } from "@/editor/sync/account";
import type { SyncEngine, SyncEvent, SyncStatus as Status } from "@/editor/sync/engine";
import { useAccountUser } from "../account/useAccountUser";
import { Icon } from "./Icon";
import { Modal } from "./widgets";
import { showToast } from "./PageToast";
import { Button, Card, IconButton, Menu, Popover, Progress, Tag, cx } from "../kit";
import { backfill, type BackfillState } from "@/editor/sync/backfill";
import { onStashNotSaved } from "@/editor/stash";
import { dbState, patternEvents } from "@/editor/sync/patternOwner";
import s from "./sync.module.css";
import { DeviceRow, DeviceSection } from "../install/InstallApp";
import { applyUpdate, NO_COPY, offlineCopy, retrySave, updateReady, watchUpdate, type OfflineCopy } from "../install/offline";
import { netMoment, netOf } from "./syncMoments";

/*
 * The sync status (B68 §13.2): always in the bar, its slot there from the first paint. One button, always clickable:
 * an icon, grown into a pill with a word when something needs a look (Offline, Not synced, N problems). A click: when it last synced,
 * what's waiting, Try again (only when something is stuck), the Problems with their actions, this device (Reset this
 * device under it) and the account's other devices. Toasts tell the moments (§13.2).
 */

/** Syncing only pulses once it has taken a while: the quick check on coming back to the app shows nothing. */
const SLOW_SYNC = 600;
function useLate(on: boolean, ms: number): boolean {
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setLate(true), ms);
    return () => {
      clearTimeout(timer);
      setLate(false);
    };
  }, [on, ms]);
  return on && late;
}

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
/**
 * The app being saved here for offline use (QW7): its progress, and one toast as it ends — saved (the first time:
 * works offline now; a new version: Reload), or failed (Try again). Said once per tab, however many bars are drawn.
 */
const copySaid = new Set<string>();
function useOfflineCopy(): OfflineCopy {
  const t = useTranslations("sync");
  const tc = useTranslations("common");
  const c = useSyncExternalStore(offlineCopy.subscribe, offlineCopy.get, () => NO_COPY);
  useEffect(() => {
    if (c.phase !== "saved" && c.phase !== "failed") return;
    const key = `${c.phase}:${c.update}:${c.total}`;
    // only an end this tab saw coming (not "saved" found at start)
    if (copySaid.has(key) || !c.total) return;
    copySaid.add(key);
    if (c.phase === "failed") showToast(t("appSaveFailed"), () => retrySave(), tc("tryAgain"));
    else if (c.update) showToast(t("updateSaved"), () => applyUpdate(), t("reload"));
    else showToast(t("appSaved"));
  }, [c, t, tc]);
  return c;
}
const saving = (c: OfflineCopy) => c.phase === "saving" && c.total > 0;

/** The bar under the icon while the app is saved, the account is read in full (first, or after a reset), or the full download runs. */
function SaveBar({ copy, down, loading }: { copy: OfflineCopy; down: BackfillState | null; loading?: Status["loading"] }) {
  const t = useTranslations("sync");
  if (saving(copy)) {
    const label = t(copy.update ? "savingUpdate" : "savingApp", { done: copy.done, total: copy.total });
    return <Progress size="sm" value={copy.done} max={copy.total} label={label} className={s.under} testId="app-save-bar" />;
  }
  if (loading) return <Progress size="sm" value={loading.done} max={loading.total ?? 0} label={loadingLabel(t, loading)} className={s.under} testId="loading-bar" />;
  if (down && downloading(down)) return <Progress size="sm" value={down.done} max={down.total} label={t("downloading", { done: down.done, total: down.total })} className={s.under} testId="backfill-bar" />;
  return null;
}

/** The account's full read, said: how far it has come. */
const loadingLabel = (t: SyncT, l: NonNullable<Status["loading"]>) =>
  l.total ? t("loadingLabel", { done: Math.min(l.done, l.total), total: l.total }) : t("loading");

const downloading = (b: BackfillState) => (b.phase === "running" || b.phase === "paused") && b.total > 0 && b.done < b.total;

function useStatus(engine: SyncEngine | null): Status | null {
  const [, tick] = useState(0);
  useEffect(() => engine?.onStatus(() => tick((n) => n + 1)), [engine]);
  return engine ? engine.status() : null;
}

/** The catalogues' id prefixes, as their brands are said (no catalogue loaded for a toast — it's in every bar). */
const BRANDS: Record<string, string> = { dmc: "DMC", anchor: "Anchor", madeira: "Madeira", dimensions: "Dimensions", avrora: "Avrora", cxc: "CXC", bead: "Mill Hill", preciosa: "Preciosa" };

type SyncT = ReturnType<typeof useTranslations<"sync">>;

/**
 * What an item is, said short: its name (a project, a fabric of one's own, a stitch), a colour's brand and number
 * ("DMC 310"), a day of progress by its project and date — else what kind of thing it is.
 */
function nameOf(engine: SyncEngine, t: SyncT, p: Problem): string {
  const { kind, id, args } = p.entry, n = p.notice;
  const copy = n?.kind === "deletedElsewhere" ? n.ours : n && n.kind !== "clamped" ? n.theirs : null;
  const typed = args[0] && typeof args[0] === "object" && "id" in args[0] ? (args[0] as Item) : null;
  const item = copy ?? engine.get(kind, id) ?? typed;
  const text = (v: unknown) => (typeof v === "string" && v ? v : null);
  if (kind === "progress") {
    const project = text(item?.project), day = text(item?.day) ?? id.split(":").pop()!;
    const name = project ? text(engine.get("project", project)?.name) : null;
    return `${name ?? t("kinds.progress")} · ${day}`;
  }
  if (text(item?.name) && kind !== "floss" && kind !== "bead") return text(item?.name)!;
  if (text(item?.brand) && text(item?.code)) return `${item!.brand as string} ${item!.code as string}`;
  if (text(item?.maker)) return [item!.maker, item!.line, item!.colourName].filter(Boolean).join(" ");
  if (kind === "stash" || kind === "want") {
    const ref = text(item?.ref) ?? id.replace(/^[a-z]+:/, "").replace(/[@~].*$/, "");
    const [prefix, code] = ref.split(":") as [string, string | undefined];
    return code && BRANDS[prefix] ? `${BRANDS[prefix]} ${code.split("/")[0]}` : ref;
  }
  return t(`kinds.${kind}`);
}

/** A problem as said: what happened to what, and (a notice) the button that answers it. */
function lineOf(engine: SyncEngine, t: SyncT, p: Problem): { text: string; action?: string } {
  const what = nameOf(engine, t, p), n = p.notice;
  if (!n || n.kind === "clamped") return { text: t("problemLine", { what, why: t(`errors.${p.error}`) }) };
  const device = engine.deviceName(n.by) ?? t("anotherDevice");
  if (n.kind === "overridden") return { text: t("overridden", { what, device }), action: t("keepTheirs") };
  if (n.kind === "deletedElsewhere") return { text: t("deletedElsewhere", { what, device }), action: t("restore") };
  return { text: t("deletedChanged", { what, device }), action: t("undoDelete") };
}

/** `compact`: in the editor's status bar (its header has no room): a smaller button, the same states. */
export function SyncStatus({ compact }: { compact?: boolean } = {}) {
  const t = useTranslations("sync");
  const f = useFormat();
  const user = useAccountUser();
  const { engine } = useAccountSync();
  const status = useStatus(engine);
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // a dialog asked from the panel: drawn outside it (a press in a dialog is outside the popover, and would close both)
  const [asking, setAsking] = useState<null | "reset" | number>(null);
  const slow = useLate(status?.state === "syncing", SLOW_SYNC);
  useSyncToasts(engine);
  // (the editor says these itself: it has its own toasts)
  usePatternToasts(!compact);
  const tc = useTranslations("common");
  useEffect(() => onStashNotSaved(() => showToast(tc("notSaved"))), [tc]);
  const down = useBackfill();
  const copy = useOfflineCopy();
  const update = useSyncExternalStore(watchUpdate, updateReady, () => false);
  if (!user || !status) {
    return (
      <span className={cx(s.slot, compact && s.compact)} data-testid="sync-status" data-state="guest">
        <DbNotice />
        <IconButton kind={compact ? "icon" : "badge"} label={saving(copy) ? t(copy.update ? "savingUpdate" : "savingApp", { done: copy.done, total: copy.total }) : t("guest")} testId="sync-button" disabled={!user}>
          <Icon name="device" size={14} />
        </IconButton>
        <SaveBar copy={copy} down={null} />
      </span>
    );
  }
  const state = status.state;
  const icon = state === "offline" ? "cloudOff" : state === "attention" || state === "notSynced" ? "cloudAlert" : state === "syncing" || state === "loading" ? "cloudUp" : "cloudDone";
  // the account being read in full (first, or after a reset): nothing shows on the pages until it's here — its bar under
  // the icon (no word: the slot never grows for it) and the label say how far it has come
  const reading = state !== "offline" && state !== "notSynced" && state !== "attention" ? status.loading : null;
  const word = state === "offline" ? (status.pending ? t("offlineWaiting", { n: status.pending }) : t("offline"))
    : state === "notSynced" ? t("notSynced", { n: status.pending })
    : state === "attention" ? (status.stopped ? t(status.stopped === "session" ? "signInAgain" : "updateApp") : t("problemsN", { n: status.problems }))
    // nothing wrong: a new version waiting, or a question about the download, still says so
    : update ? t("update")
    : down.asking !== undefined ? t("picturesAsk")
    : null;
  const label = word ?? (reading ? loadingLabel(t, reading) : saving(copy) ? t(copy.update ? "savingUpdate" : "savingApp", { done: copy.done, total: copy.total }) : downloading(down) ? t("downloading", { done: down.done, total: down.total }) : state === "syncing" ? t("syncing") : status.lastSynced ? t("syncedAt", { time: f.date(status.lastSynced, "time") }) : t("synced"));
  return (
    <span className={cx(s.slot, compact && s.compact)} data-testid="sync-status" data-state={state}>
      <DbNotice />
      <IconButton ref={anchor} kind={compact && !word ? "icon" : "badge"} label={label}
        tone={word ? (state === "attention" ? "danger" : "accent") : undefined} word={word ? <span data-testid="sync-word">{word}</span> : undefined} testId="sync-button" aria-expanded={open} className={cx(slow && s.syncing)} onClick={() => setOpen((o) => !o)}>
        <Icon name={icon} size={14} />
      </IconButton>
      <SaveBar copy={copy} down={down} loading={status.loading} />
      <Popover anchor={anchor} open={open} onClose={() => setOpen(false)} label={t("title")} testId="sync-panel">
        <SyncPanel engine={engine!} status={status} down={down} onAsk={(a) => {
          setOpen(false);
          setAsking(a);
        }} />
      </Popover>
      {asking === "reset" && (
        <Modal title={t("resetTitle")} narrow onClose={() => setAsking(null)} testId="sync-reset-dialog" buttons={[{ label: tc("cancel") }, {
          label: t("resetConfirm"), danger: true, onClick: async () => {
            try {
              await engine!.reset();
              resetting.add(engine!);
              showToast(t("resetDone"));
            } catch {
              showToast(tc("notSaved"));
            }
          },
        }]}>
          <p>{status.pending ? t("resetBodyWaiting", { n: status.pending }) : t("resetBody")}</p>
        </Modal>
      )}
      {typeof asking === "number" && (
        <Modal title={t("discardTitle")} narrow onClose={() => setAsking(null)} buttons={[{ label: tc("cancel") }, { label: t("discardConfirm"), danger: true, onClick: () => engine!.discardProblem(asking) }]}>
          <p>{t("discardBody")}</p>
        </Modal>
      )}
    </span>
  );
}

function SyncPanel({ engine, status, down, onAsk }: { engine: SyncEngine; status: Status; down: BackfillState; onAsk: (what: "reset" | number) => void }) {
  const t = useTranslations("sync");
  const f = useFormat();
  const tc = useTranslations("common");
  const problems = engine.problems();
  const update = useSyncExternalStore(watchUpdate, updateReady, () => false);
  const [updating, setUpdating] = useState(false);
  const reload = () => {
    setUpdating(true);
    void applyUpdate().catch(() => setUpdating(false));
  };
  const kinds = Object.entries(status.pendingByKind);
  // syncing goes by itself: the button only when something is stuck (and trying again could help)
  const stuck = status.state === "offline" || status.state === "notSynced" || (status.state === "attention" && !status.stopped);
  return (
    <div className={s.panel}>
      <div className={s.row}>
        <h3>{t("title")}</h3>
        {stuck && <Button size="sm" testId="sync-now" onClick={() => engine.wake()}>{tc("tryAgain")}</Button>}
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
          <p>{t("picturesQuestion", { size: Math.max(1, Math.round(down.asking / 1048576)) })}</p>
          <div className={s.row}>
            <Button size="sm" variant="primary" testId="pictures-now" onClick={() => backfill.choosePictures("now")}>{t("picturesNow")}</Button>
            <Button size="sm" testId="pictures-wifi" onClick={() => backfill.choosePictures("wifi")}>{t("picturesWifi")}</Button>
            <Button size="sm" variant="ghost" testId="pictures-opened" onClick={() => backfill.choosePictures("opened")}>{t("picturesOpened")}</Button>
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
                <span>{lineOf(engine, t, p).text}</span>
                <Menu label="⋯" title={t("problemActions")} items={[
                  p.notice
                    ? { label: lineOf(engine, t, p).action!, onClick: () => void answer(engine, p.key!, tc("notSaved")) }
                    : { label: tc("tryAgain"), onClick: () => void engine.retryProblem(p.key!) },
                  { label: t("report"), onClick: () => void navigator.clipboard?.writeText(JSON.stringify(p)) },
                  // dismissing a B2 or B4 loses nothing of what's here; a change that wasn't applied (B3) is asked about
                  p.notice && p.notice.kind !== "deletedElsewhere"
                    ? { label: t(p.notice.kind === "overridden" ? "keepMine" : "keepDeleted"), onClick: () => void engine.discardProblem(p.key!) }
                    : { label: t("discard"), onClick: () => onAsk(p.key!) },
                ]} />
              </li>
            ))}
          </ul>
        </>
      )}
      <Card className={s.card}>
        <DeviceSection footer={
          <div className={s.reset}>
            {/* it reads everything again from the account: not while offline */}
            <Button size="sm" testId="sync-reset" disabled={status.state === "offline"} onClick={() => onAsk("reset")}><Icon name="rotate" size={14} />{t("reset")}</Button>
            <p className={s.muted} data-testid="sync-reset-hint">{t(status.state === "offline" ? "resetOffline" : "resetHint")}</p>
          </div>
        } />
      </Card>
      <OtherDevices engine={engine} />
    </div>
  );
}

/** The account's other devices (when there are any): what each calls itself, when it last synced, what it holds back. */
function OtherDevices({ engine }: { engine: SyncEngine }) {
  const t = useTranslations("sync");
  const f = useFormat();
  // "now" as the panel opened: a time shown doesn't change under the reader
  const [now] = useState(Date.now);
  const devices = engine.otherDevices();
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

/** Another tab and a database upgrade (B69 L2): said over the page — nothing here saves until it's dealt with. */
function DbNotice() {
  const t = useTranslations("sync");
  const db = useSyncExternalStore(dbState.subscribe, dbState.get, () => "ok" as const);
  if (db === "ok") return null;
  const outdated = db === "outdated";
  return (
    <Modal title={t(outdated ? "outdatedTitle" : "blockedTitle")} narrow locked onClose={() => {}} testId={`db-${db}`}
      buttons={outdated ? [{ label: t("reload"), primary: true, onClick: () => window.location.reload() }] : []}>
      <p>{t(outdated ? "outdatedBody" : "blockedBody")}</p>
    </Modal>
  );
}

/** A pattern deleted on another device (B69 H3, D2): said once the tab is looked at. */
function usePatternToasts(on: boolean) {
  const t = useTranslations("toasts");
  useEffect(() => {
    if (!on) return;
    let waiting: string | null = null;
    const say = () => {
      if (!waiting || document.visibilityState === "hidden") return;
      showToast(waiting);
      waiting = null;
    };
    const off = patternEvents.subscribe((e) => {
      if (e.type !== "gone" && e.type !== "revived") return;
      waiting = t(e.type === "gone" ? "patternGone" : "patternBack", { name: e.name });
      say();
    });
    document.addEventListener("visibilitychange", say);
    return () => {
      off();
      document.removeEventListener("visibilitychange", say);
    };
  }, [on, t]);
}

const answer = (engine: SyncEngine, key: number, failed: string) => engine.answerProblem(key).catch(() => showToast(failed));

/** Engines reset from this tab whose read hasn't finished: told once it has. */
const resetting = new WeakSet<SyncEngine>();

/** The problems this page has said already (by engine): the toast is a view of the entry, said once per tab. */
const said = new WeakMap<SyncEngine, Set<number>>();


/**
 * The moments, as toasts (§13.2): a notice with its action, a change set aside, going offline, back online. Problems
 * are said from the list — kept there, so a hidden tab says them once it's looked at, and every tab can.
 */
function useSyncToasts(engine: SyncEngine | null) {
  const t = useTranslations("sync");
  const tc = useTranslations("common");
  useEffect(() => {
    if (!engine) return;
    const net = netOf(engine);
    // where the account already was reached when this page began (the editor has no earlier page to have seen it)
    netMoment(net, engine.status());
    const shown = said.get(engine) ?? new Set<number>();
    said.set(engine, shown);
    const sayProblems = () => {
      if (document.visibilityState === "hidden") return;
      for (const p of engine.problems()) {
        // older than this page: in the list and the status word, not said again at every open
        if (shown.has(p.key!) || p.at < performance.timeOrigin) continue;
        shown.add(p.key!);
        net.noticed = true;
        const line = lineOf(engine, t, p);
        showToast(line.text, line.action ? () => answer(engine, p.key!, tc("notSaved")) : undefined, line.action);
      }
    };
    const offEvents = engine.onEvent((e: SyncEvent) => {
      if (document.visibilityState === "hidden") return;
      if (e.type === "notice" && e.notice.kind === "clamped") {
        net.noticed = true;
        const entry = { kind: e.notice.itemKind, id: e.notice.id, args: [] } as unknown as Problem["entry"];
        showToast(t("clamped", { what: nameOf(engine, t, { entry, error: "conflict", at: 0 }) }));
      } else if (e.type === "stopped") showToast(t(e.why === "session" ? "signInAgain" : "updateApp"));
    });
    const offStatus = engine.onStatus(() => {
      sayProblems();
      if (resetting.has(engine) && !engine.status().loading) {
        resetting.delete(engine);
        showToast(t("resetLoaded"));
      }
      const said = netMoment(net, engine.status());
      if (said === "wentOffline") showToast(accountSync.get().installed ? t("wentOffline") : t("wentOfflineTab"));
      else if (said) showToast(t("backOnline", { n: said.backOnline }));
    });
    document.addEventListener("visibilitychange", sayProblems);
    sayProblems();
    return () => {
      offEvents();
      offStatus();
      document.removeEventListener("visibilitychange", sayProblems);
    };
  }, [engine, t, tc]);
}
