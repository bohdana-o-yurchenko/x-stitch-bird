"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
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
import { onStashNotSaved } from "@/editor/stash";
import { dbState, patternEvents } from "@/editor/sync/patternOwner";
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
  // the service workers (B68 step C) are started from here: in every bar of the app
  useEffect(() => startOffline(), []);
  const user = useAccountUser();
  const { engine } = useAccountSync();
  const status = useStatus(engine);
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useSyncToasts(engine);
  // (the editor says these itself: it has its own toasts)
  usePatternToasts(!compact);
  const tc = useTranslations("common");
  useEffect(() => onStashNotSaved(() => showToast(tc("notSaved"))), [tc]);
  const down = useBackfill();
  const update = useSyncExternalStore(watchUpdate, updateReady, () => false);
  if (!user || !status) {
    return (
      <span className={cx(s.slot, compact && s.compact)} data-testid="sync-status" data-state="guest">
        <DbNotice />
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
    // nothing wrong: a new version waiting, or a question about the download, still says so
    : update ? t("update")
    : down.asking !== undefined ? t("picturesAsk")
    : null;
  const label = word ?? (downloading(down) ? t("downloading", { done: down.done, total: down.total }) : state === "syncing" ? t("syncing") : status.lastSynced ? t("syncedAt", { time: new Date(status.lastSynced).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }) : t("synced"));
  return (
    <span className={cx(s.slot, compact && s.compact)} data-testid="sync-status" data-state={state}>
      <DbNotice />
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
  const [updating, setUpdating] = useState(false);
  const reload = () => {
    setUpdating(true);
    void applyUpdate().catch(() => setUpdating(false));
  };
  const kinds = Object.entries(status.pendingByKind);
  return (
    <div className={s.panel}>
      <div className={s.row}>
        <h3>{t("title")}</h3>
        <Button size="sm" testId="sync-now" onClick={() => engine.wake()}>{t("syncNow")}</Button>
      </div>
      <p className={s.muted}>{status.lastSynced ? t("lastSynced", { when: new Date(status.lastSynced).toLocaleString() }) : t("neverSynced")}</p>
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
                <span>{lineOf(engine, t, p).text}</span>
                <Menu label="⋯" title={t("problemActions")} items={[
                  p.notice
                    ? { label: lineOf(engine, t, p).action!, onClick: () => void answer(engine, p.key!, tc("notSaved")) }
                    : { label: tc("tryAgain"), onClick: () => void engine.retryProblem(p.key!) },
                  { label: t("report"), onClick: () => void navigator.clipboard?.writeText(JSON.stringify(p)) },
                  // dismissing a B2 or B4 loses nothing of what's here; a change that wasn't applied (B3) is asked about
                  p.notice && p.notice.kind !== "deletedElsewhere"
                    ? { label: t(p.notice.kind === "overridden" ? "keepMine" : "keepDeleted"), onClick: () => void engine.discardProblem(p.key!) }
                    : { label: t("discard"), onClick: () => setAsking(p.key!) },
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

/** The problems this page has said already (by engine): the toast is a view of the entry, said once per tab. */
const said = new WeakMap<SyncEngine, Set<number>>();

/**
 * The moments, as toasts (§13.2): a notice with its action, a change set aside, going offline, back online. Problems
 * are said from the list — kept there, so a hidden tab says them once it's looked at, and every tab can.
 */
function useSyncToasts(engine: SyncEngine | null) {
  const t = useTranslations("sync");
  const tc = useTranslations("common");
  // `noticed`: a toast about a problem was shown since going offline — the "back online" word doesn't take its place
  const net = useRef({ offline: false, waiting: 0, noticed: false });
  useEffect(() => {
    if (!engine) return;
    const shown = said.get(engine) ?? new Set<number>();
    said.set(engine, shown);
    const sayProblems = () => {
      if (document.visibilityState === "hidden") return;
      for (const p of engine.problems()) {
        // older than this page: in the list and the status word, not said again at every open
        if (shown.has(p.key!) || p.at < performance.timeOrigin) continue;
        shown.add(p.key!);
        net.current.noticed = true;
        const line = lineOf(engine, t, p);
        showToast(line.text, line.action ? () => answer(engine, p.key!, tc("notSaved")) : undefined, line.action);
      }
    };
    const offEvents = engine.onEvent((e: SyncEvent) => {
      if (document.visibilityState === "hidden") return;
      if (e.type === "notice" && e.notice.kind === "clamped") {
        net.current.noticed = true;
        const entry = { kind: e.notice.itemKind, id: e.notice.id, args: [] } as unknown as Problem["entry"];
        showToast(t("clamped", { what: nameOf(engine, t, { entry, error: "conflict", at: 0 }) }));
      } else if (e.type === "stopped") showToast(t(e.why === "session" ? "signInAgain" : "updateApp"));
    });
    const offStatus = engine.onStatus(() => {
      sayProblems();
      const st = engine.status();
      if (st.state === "offline" && !net.current.offline) {
        net.current = { offline: true, waiting: st.pending, noticed: false };
        showToast(accountSync.get().installed ? t("wentOffline") : t("wentOfflineTab"));
      } else if (st.state === "offline") net.current.waiting = Math.max(net.current.waiting, st.pending);
      else if (net.current.offline && st.state === "synced" && !st.pending) {
        if (net.current.waiting && !net.current.noticed) showToast(t("backOnline", { n: net.current.waiting }));
        net.current = { offline: false, waiting: 0, noticed: false };
      }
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
