"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import type { Problem } from "@/core/sync/store";
import { accountSync, type AccountSync } from "@/editor/sync/account";
import type { SyncEngine, SyncEvent, SyncStatus as Status } from "@/editor/sync/engine";
import { backfill, type BackfillState } from "@/editor/sync/backfill";
import { onStashNotSaved } from "@/editor/stash";
import { dbState, patternEvents } from "@/editor/sync/patternOwner";
import { kindsWaiting, useWaitingPatterns } from "./useWaitingPatterns";
import { applyUpdate, NO_COPY, offlineCopy, otherBuild, retrySave, updateReady, watchUpdate, worksOffline, type OfflineCopy } from "../install/offline";
import { useAccountUser } from "../account/useAccountUser";
import { useFormat } from "./useFormat";
import { showToast } from "./PageToast";
import { downloading, loadingLabel, saving } from "./syncWords";
import { answer, lineOf, nameOf } from "./syncLines";
import { netMoment, netOf } from "./syncMoments";

/*
 * The sync status's logic (B68 §13.2): the engine's state, the toasts that tell the moments, the words for a problem.
 * `SyncStatus.tsx` lays it out.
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

/** The installed app's full download (B68 §15): its progress (its first end is said with the app's, below). */
const useBackfill = (): BackfillState => useSyncExternalStore(backfill.subscribe, backfill.get, backfill.get);
/**
 * The app being saved here for offline use (QW7): its progress, and its moments as toasts — works offline now (the app
 * and the account's first download, `down`, both here; null: nothing to download), a new version saved (Reload), or
 * failed (Try again). Each said once per tab (a version's, once per version), however many bars are drawn.
 */
const copySaid = new Set<string>();
function useOfflineCopy(down: BackfillState | null): OfflineCopy {
  const t = useTranslations("sync");
  const tc = useTranslations("common");
  const c = useSyncExternalStore(offlineCopy.subscribe, offlineCopy.get, () => NO_COPY);
  useEffect(() => {
    const once = (key: string, say: () => void) => {
      if (copySaid.has(key)) return;
      copySaid.add(key);
      say();
    };
    if (worksOffline(c, down)) once("offline", () => showToast(t("appSaved")));
    if (c.phase === "failed" && c.total) once(`failed:${c.version}`, () => showToast(t("appSaveFailed"), () => retrySave(), tc("tryAgain")));
    // (this build saved once more isn't a new version)
    if (c.phase === "saved" && c.update && otherBuild(c.version)) once(`update:${c.version}`, () => showToast(t("updateSaved"), () => applyUpdate(), t("reload")));
  }, [c, down, t, tc]);
  return c;
}
function useStatus(engine: SyncEngine | null): Status | null {
  const [, tick] = useState(0);
  useEffect(() => engine?.onStatus(() => tick((n) => n + 1)), [engine]);
  return engine ? engine.status() : null;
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
  const f = useFormat();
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
        const line = lineOf(engine, t, p, f.moment);
        showToast(line.text, line.action ? () => answer(engine, t, p, tc("notSaved")) : undefined, line.action);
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
  }, [engine, t, tc, f]);
}

/**
 * The bar's button without its look: the engine's state as the icon, the word and the label say it (§13.2), the
 * panel's open state, the dialogs the panel asks for (reset, discard a problem), the save-bar's state.
 * `compact`: in the editor's status bar (its header has no room); the editor says its own pattern toasts.
 */
export function useSyncStatus(compact?: boolean) {
  const t = useTranslations("sync");
  const tc = useTranslations("common");
  const f = useFormat();
  const user = useAccountUser();
  const { engine, user: owner, installed } = useAccountSync();
  const status = useStatus(engine);
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // a dialog asked from the panel: drawn outside it (a press in a dialog is outside the popover, and would close both)
  const [asking, setAsking] = useState<null | "reset" | number>(null);
  const patterns = useWaitingPatterns();
  // all sent but a design: not "synced" yet
  const drawn = status?.state === "synced" && patterns ? "syncing" : status?.state;
  const slow = useLate(drawn === "syncing", SLOW_SYNC);
  useSyncToasts(engine);
  // (the editor says these itself: it has its own toasts)
  usePatternToasts(!compact);
  useEffect(() => onStashNotSaved(() => showToast(tc("notSaved"))), [tc]);
  const down = useBackfill();
  // (only the installed app's own window, signed in, downloads the account)
  const copy = useOfflineCopy(owner && installed ? down : null);
  const update = useSyncExternalStore(watchUpdate, updateReady, () => false);
  const base = { user, engine, status, anchor, open, setOpen, asking, setAsking, slow, down, copy, update };
  if (!user || !status) {
    return { ...base, guest: true as const, label: saving(copy) ? t(copy.update ? "savingUpdate" : "savingApp", { done: copy.done, total: copy.total }) : t("guest") };
  }
  const state = drawn!;
  const icon = state === "offline" ? "cloudOff" : state === "attention" || state === "notSynced" ? "cloudAlert" : state === "syncing" || state === "loading" ? "cloudUp" : "cloudDone";
  // the account being read in full (first, or after a reset): nothing shows on the pages until it's here — its bar under
  // the icon (no word: the slot never grows for it) and the label say how far it has come
  const reading = state !== "offline" && state !== "notSynced" && state !== "attention" ? status.loading : null;
  const waiting = status.pending + patterns;
  const word = state === "offline" ? (waiting ? t("offlineWaiting", { n: waiting }) : t("offline"))
    : state === "notSynced" ? t("notSynced", { n: waiting })
    : state === "attention" ? (status.stopped ? t(status.stopped === "session" ? "signInAgain" : "updateApp") : t("problemsN", { n: status.problems }))
    // nothing wrong: a new version waiting, or a question about the download, still says so
    : update ? t("update")
    : down.asking !== undefined ? t("picturesAsk")
    : null;
  const label = word ?? (reading ? loadingLabel(t, reading) : saving(copy) ? t(copy.update ? "savingUpdate" : "savingApp", { done: copy.done, total: copy.total }) : downloading(down) ? t("downloading", { done: down.done, total: down.total }) : state === "syncing" ? t("syncing") : status.lastSynced ? t("syncedAt", { time: f.date(status.lastSynced, "time") }) : t("synced"));
  return {
    ...base, guest: false as const, state, icon, word, label,
    /** Reads everything again from the account; said when done. */
    reset: async () => {
      try {
        await engine!.reset();
        resetting.add(engine!);
        showToast(t("resetDone"));
      } catch {
        showToast(tc("notSaved"));
      }
    },
    discard: (key: number) => engine!.discardProblem(key),
  };
}

/** The panel's state: the problems, a new version waiting, the Reload button, whether it's stuck. */
export function useSyncPanel(engine: SyncEngine, status: Status) {
  const problems = engine.problems();
  const patterns = useWaitingPatterns();
  const update = useSyncExternalStore(watchUpdate, updateReady, () => false);
  const [updating, setUpdating] = useState(false);
  const tc = useTranslations("common");
  const t = useTranslations("sync");
  const f = useFormat();
  return {
    problems, update, updating,
    reload: () => {
      setUpdating(true);
      void applyUpdate().catch(() => setUpdating(false));
    },
    kinds: kindsWaiting(status, patterns),
    // the sync button says Try again when something is stuck (and trying again could help), else Sync now
    stuck: status.state === "offline" || status.state === "notSynced" || (status.state === "attention" && !status.stopped),
    wake: () => engine.wake(),
    line: (p: Problem) => lineOf(engine, t, p, f.moment),
    answer: (p: Problem) => void answer(engine, t, p, tc("notSaved")),
    keep: (p: Problem) => void answer(engine, t, p, tc("notSaved"), true),
    retry: (key: number) => void engine.retryProblem(key),
    discardNow: (key: number) => void engine.discardProblem(key),
    report: (p: Problem) => void navigator.clipboard?.writeText(JSON.stringify(p)),
    choosePictures: (how: "now" | "wifi" | "opened") => backfill.choosePictures(how),
    resumeDownload: () => backfill.resume(),
  };
}

/** The account's other devices (when there are any): "now" as the panel opened — a time shown doesn't change under the reader. */
export function useOtherDevices(engine: SyncEngine) {
  const [now] = useState(Date.now);
  return { now, devices: engine.otherDevices() };
}

/** Another tab and a database upgrade (B69 L2): the database's state. */
export function useDbState() {
  return useSyncExternalStore(dbState.subscribe, dbState.get, () => "ok" as const);
}
