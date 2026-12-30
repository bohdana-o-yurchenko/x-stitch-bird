"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { sharedLibrary, type Library } from "@/editor/library";
import { takeHandedBack } from "@/editor/startRequest";
import type { PatternSummary } from "@/editor/types";
import { byDesigner, DESIGN_SORTS, searchDesigns, sortDesigns, workedOnLast, type DesignSort } from "@/core/pattern/designList";
import { showToast } from "../common/PageToast";
import { readUsage } from "../common/usage";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { useChoice } from "../hooks/useChoice";
import { useClosedGroups } from "../hooks/useClosedGroups";
import type { DesignActions } from "./useDesignMenu";

type Current = NonNullable<Awaited<ReturnType<Library["current"]>>>;

const VIEWS = ["gallery", "list"] as const;

/** My designs: the account's and this browser's patterns, the three last worked on, and how they are shown. */
export function useHomePage() {
  const t = useTranslations("home");
  const lib = sharedLibrary();
  const { session, isPending, allowed } = useSignedInOnly();
  const u = session?.user;
  // the session's person, or until it answers the one here last time: the list doesn't wait for it (B69 M9)
  const signedIn = allowed;
  const [items, setItems] = useState<PatternSummary[] | null>(null);
  /** The one open in the editor last; undefined until known (the list and the cards wait for it: it is among them). */
  const [current, setCurrent] = useState<Current | null | undefined>(undefined);
  const [moving, setMoving] = useState<{ done: number; count: number } | null>(null);
  /** The account filled up while moving: how many it holds at most. */
  const [full, setFull] = useState<number | null>(null);
  const tAll = useTranslations();
  // why a new pattern didn't come in (a bad file): said once, on arrival back from the editor — a toast, over the page
  useEffect(() => {
    const back = takeHandedBack();
    if (back) showToast(tAll(back.key, back.values));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [view, setView] = useChoice("patternsView", VIEWS, "list");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useChoice<DesignSort>("patternsSort", DESIGN_SORTS, "designer");
  const closed = useClosedGroups("patterns");
  // folded while searching: for this search only, what is remembered stays (as on Projects)
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  if (!query.trim() && folded.size) setFolded(new Set());
  /** When the page was opened: "edited" for the last pattern while its saved copy isn't listed yet. */
  const [openedAt] = useState(Date.now);

  const [failed, setFailed] = useState(false);
  /** The list came once, or couldn't. */
  const [answered, setAnswered] = useState(false);
  const refresh = () => {
    // couldn't be listed: said, with Try again — not shown as "no designs"
    void lib.list().then(setItems).catch(() => setFailed(true)).finally(() => setAnswered(true));
    void lib.current().then(setCurrent, () => setCurrent(null));
    if (u) readUsage(true);
  };
  useEffect(() => {
    if (isPending) return;
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lib, isPending, signedIn, u?.id]);
  // the account's list changed behind the page (asked again, or the sync brought news): read again
  useEffect(() => lib.onList(() => void lib.list().then(setItems, () => {})), [lib]);

  const onlyHere = signedIn ? (items ?? []).filter((p) => p.where === "browser") : [];
  const move = async () => {
    setMoving({ done: 0, count: onlyHere.length });
    const r = await lib.moveToAccount(onlyHere.map((p) => p.id), (done) => setMoving({ done, count: onlyHere.length }));
    setFull(r.limit ?? null);
    if (r.tooBig) showToast(t("tooBigToMove", { n: r.tooBig }));
    setMoving(null);
    refresh();
  };

  // the open one may not be saved yet: listed all the same. The list holds every design, those on top too (redesign L4)
  const all = useMemo(() => {
    const saved: PatternSummary[] = items ?? [];
    if (!current || saved.some((p) => p.id === current.id)) return saved;
    return [{ id: current.id, name: current.name, w: current.w, h: current.h, updatedAt: openedAt }, ...saved];
  }, [items, current, openedAt]);
  const onTop = workedOnLast(all, current?.id ?? null);
  const shown = sortDesigns(searchDesigns(all, query), sort);
  const ready = answered && current !== undefined;
  const nothing = !!items && !all.length;
  // by designer; their names at the left are of what is found (nothing: of all)
  const groups = sort === "designer" ? byDesigner(shown, t("noDesigner")) : null;
  const designers = byDesigner(shown.length ? shown : all, t("noDesigner"));
  const actions: DesignActions = { lib, signedIn, onChanged: refresh, onNotice: (text: string) => showToast(text) };
  const retry = () => {
    setFailed(false);
    refresh();
  };

  const open = (key: string) => (query.trim() ? !folded.has(key) : !closed.isClosed(key));
  const setOpen = (key: string, to: boolean) => {
    if (!query.trim()) return closed.setClosed(key, !to);
    const next = new Set(folded);
    if (to) next.delete(key);
    else next.add(key);
    setFolded(next);
  };

  /** A designer's group is ready to be gone to; false: nothing of theirs in the list. */
  const pick = (key: string) => {
    if (!shown.length) return false;
    if (sort !== "designer") setSort("designer");
    if (!open(key)) setOpen(key, true);
    return true;
  };

  return { open, setOpen, pick, lib, allowed, ready, groups, designers, items, current, onTop, nothing, shown, onlyHere, moving, full, move, view, setView, query, setQuery, sort, setSort, failed, retry, actions };
}

export type HomePageVM = ReturnType<typeof useHomePage>;
