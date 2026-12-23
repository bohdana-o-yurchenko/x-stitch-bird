"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Translate } from "@/core/labels/keyLabel";
import { marksLeft, nextUnmarked } from "@/core/readerCheck/next";
import { summarize } from "@/core/readerCheck/summary";
import { CHECK_KINDS, type Mark } from "@/core/readerCheck/types";
import { checkStore, checkSuite, downloadCheckFile, firstReadFailed, newCheckId, type CheckKind, type CheckRun, type CheckStore } from "@/editor/readerChecks";
import { useSession } from "../account/useSession";
import { useOpenSignIn } from "../home/PagesShell";
import { showToast } from "../common/PageToast";
import { readStored, writeStored } from "@/core/storedJson";

/** The tab and each kind's check last open, remembered in this browser. */
const PREFS = "checkPage";
function readPrefs(): { kind: CheckKind; current: Partial<Record<CheckKind, string>> } {
  const fromUrl = new URLSearchParams(window.location.search).get("file") as CheckKind | null;
  return readStored(PREFS, (stored) => {
    const v = (stored ?? {}) as { kind?: CheckKind; current?: Partial<Record<CheckKind, string>> };
    return { kind: fromUrl && CHECK_KINDS.includes(fromUrl) ? fromUrl : v.kind && CHECK_KINDS.includes(v.kind) ? v.kind : "oxs", current: v.current ?? {} };
  });
}

const blank = (kind: CheckKind): CheckRun => ({ id: newCheckId(), kind, app: kind === "pk" ? "Pattern Keeper" : "", marks: {}, updated: Date.now() });

/** The page's checks: the file picked, the check open and its marks, kept here and in the account. */
export function useReaderCheck() {
  const t = useTranslations("readerCheck");
  const root = useTranslations();
  const locale = useLocale();
  const lang: "uk" | "en" = locale === "uk" ? "uk" : "en";
  const { data: session, isPending } = useSession();
  const openSignIn = useOpenSignIn();
  const u = session?.user;

  const [prefs] = useState(readPrefs);
  const [kind, setKind] = useState<CheckKind>(prefs.kind);
  const [currentIds, setCurrentIds] = useState<Partial<Record<CheckKind, string>>>(prefs.current);
  const [store, setStore] = useState<CheckStore | null>(null);
  const [runs, setRuns] = useState<CheckRun[] | null>(null);
  /** The account: couldn't be reached (the checks are then kept in this browser), or keeps as many as it may. */
  const [problem, setProblem] = useState<"down" | "full" | null>(null);
  /** Try again: the store is asked for once more. */
  const [tries, setTries] = useState(0);
  /** Each kind's new check, not saved until something is put in it. */
  const [drafts, setDrafts] = useState<Record<CheckKind, CheckRun>>(() => ({ oxs: blank("oxs"), pk: blank("pk"), pdf: blank("pdf") }));
  const [selected, setSelected] = useState<string | null>(null);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [confirm, setConfirm] = useState<"clear" | null>(null);
  const [downloading, setDownloading] = useState(false);

  // the store: the account signed in (this browser's checks move into it), else this browser
  useEffect(() => {
    if (isPending) return;
    let gone = false;
    void (async () => {
      // the person's records (B68): the account's signed in — a guest's checks were adopted into it at sign-in —
      // else this browser's guest database; the account not reached: what this device has, said so
      const st = checkStore(u?.id ?? null);
      const list = (await st.list()) ?? [];
      if (gone) return;
      setStore(st);
      setRuns(list);
      setProblem(u && firstReadFailed() ? "down" : null);
    })();
    return () => {
      gone = true;
    };
  }, [isPending, u?.id, tries]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    writeStored(PREFS, { kind, current: currentIds });
    const url = new URL(window.location.href);
    url.searchParams.set("file", kind);
    window.history.replaceState(null, "", url);
  }, [kind, currentIds]);

  const suite = useMemo(() => checkSuite(kind), [kind]);
  const ofKind = useMemo(() => (runs ?? []).filter((r) => r.kind === kind), [runs, kind]);
  const draft = drafts[kind];
  const run: CheckRun = ofKind.find((r) => r.id === currentIds[kind]) ?? (draft.id === currentIds[kind] || !ofKind.length ? draft : ofKind[0]!);

  // saving: this browser at once, the account a moment after the last change
  const pending = useRef<CheckRun | null>(null);
  const flush = useCallback(() => {
    const c = pending.current;
    pending.current = null;
    if (c && store) void store.save(c).then((r) => store.many && setProblem(r === "saved" ? null : r === "full" ? "full" : "down"));
  }, [store]);
  useEffect(() => () => flush(), [flush]);
  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [flush]);

  const update = (change: Partial<Pick<CheckRun, "app" | "marks">>) => {
    const next: CheckRun = { ...run, ...change, updated: Date.now() };
    setRuns((list) => [next, ...(list ?? []).filter((r) => r.id !== next.id && (store?.many || r.kind !== next.kind))]);
    setCurrentIds((c) => ({ ...c, [kind]: next.id }));
    if (next.id === draft.id) setDrafts((d) => ({ ...d, [kind]: blank(kind) }));
    pending.current = next;
    // kept on this device at once (B68: written as the mark is made); the records engine sends it to the account behind
    flush();
    return next;
  };

  const items = suite.items;
  const mark = (id: string, m: Mark | null) => {
    const marks = { ...run.marks };
    if (m) marks[id] = m;
    else delete marks[id];
    const was = marksLeft(items, run.marks);
    update({ marks });
    // the last one marked: the results
    if (was > 0 && marksLeft(items, marks) === 0) setResultsOpen(true);
    // "all good": on to the next one not marked yet
    if (m?.v === "ok") {
      const next = nextUnmarked(items, id, marks);
      if (next) setSelected(next.id);
    }
  };

  const startNew = () => {
    flush();
    const c = blank(kind);
    setDrafts((d) => ({ ...d, [kind]: c }));
    setCurrentIds((ids) => ({ ...ids, [kind]: c.id }));
    setSelected(null);
  };
  const clear = () => {
    update({ marks: {} });
    setSelected(null);
  };
  const remove = async () => {
    flush();
    if (store) await store.remove(run.id);
    setRuns((list) => (list ?? []).filter((r) => r.id !== run.id));
    setCurrentIds((ids) => ({ ...ids, [kind]: undefined }));
    setSelected(null);
    // no question asked: the toast takes it back
    const gone = run;
    showToast(t("deletedToast"), async () => {
      if (store) await store.save(gone);
      setRuns((list) => [gone, ...(list ?? []).filter((r) => r.id !== gone.id)]);
      setCurrentIds((ids) => ({ ...ids, [gone.kind]: gone.id }));
    });
  };
  const download = async () => {
    setDownloading(true);
    try {
      await downloadCheckFile(kind, root as unknown as Translate);
    } finally {
      setDownloading(false);
    }
  };

  const sum = useMemo(() => summarize(items, run.marks), [items, run.marks]);
  const done = sum.total - sum.left;
  const saved = ofKind.some((r) => r.id === run.id);

  const showKind = (k: CheckKind) => {
    flush();
    setKind(k);
    setSelected(null);
  };
  const openRun = (id: string) => {
    flush();
    setCurrentIds((ids) => ({ ...ids, [kind]: id }));
    setSelected(null);
  };
  const retry = () => setTries((n) => n + 1);
  const setApp = (app: string) => void update({ app });

  return {
    lang, signedIn: !!u, isPending, openSignIn, kind, showKind, runs, run, ofKind, saved, openRun, startNew, store, problem, retry,
    suite, items, selected, setSelected, mark, sum, done, setApp, clear, remove, download, downloading, resultsOpen, setResultsOpen, confirm, setConfirm,
  };
}

export type ReaderCheckVM = ReturnType<typeof useReaderCheck>;
