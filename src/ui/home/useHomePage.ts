"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { createLibrary, type Library } from "@/editor/library";
import { takeHandedBack } from "@/editor/startRequest";
import type { PatternSummary } from "@/editor/types";
import { DESIGN_SORTS, searchDesigns, sortDesigns, type DesignSort } from "@/core/pattern/designList";
import { showToast } from "../common/PageToast";
import { readUsage } from "../common/usage";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { useChoice } from "../hooks/useChoice";
import type { DesignActions } from "./useDesignMenu";

type Current = NonNullable<Awaited<ReturnType<Library["current"]>>>;

const VIEWS = ["gallery", "list"] as const;

/** My designs: the account's and this browser's patterns, the one to continue, and how they are shown. */
export function useHomePage() {
  const t = useTranslations("home");
  const lib = useMemo(() => createLibrary(), []);
  const { session, isPending, allowed } = useSignedInOnly();
  const u = session?.user;
  // the session's person, or until it answers the one here last time: the list doesn't wait for it (B69 M9)
  const signedIn = allowed;
  const [items, setItems] = useState<PatternSummary[] | null>(null);
  /** The one to continue; undefined until known (the page waits for it: its card would push the list down). */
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
  const [view, setView] = useChoice("patternsView", VIEWS, "gallery");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useChoice<DesignSort>("patternsSort", DESIGN_SORTS, "recent");
  /** When the page was opened: "edited" for the last pattern while its saved copy isn't listed yet. */
  const [openedAt] = useState(Date.now);

  const [failed, setFailed] = useState(false);
  const refresh = () => {
    // couldn't be listed: said, with Try again — not shown as "no designs"
    void lib.list().then(setItems).catch(() => setFailed(true));
    void lib.current().then(setCurrent, () => setCurrent(null));
    if (u) readUsage(true);
  };
  useEffect(() => {
    if (isPending) return;
    lib.setSignedIn(signedIn);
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

  // signed out there is one pattern, the one to continue (SPEC §15.37); signed in it isn't listed again below
  const others = signedIn ? (items ?? []).filter((p) => p.id !== current?.id) : [];
  const shown = sortDesigns(searchDesigns(others, query), sort);
  const currentItem: PatternSummary | null = current ? (items?.find((p) => p.id === current.id) ?? { id: current.id, name: current.name, w: current.w, h: current.h, updatedAt: openedAt }) : null;
  const nothing = !!items && !current && !others.length;
  const actions: DesignActions = { lib, signedIn, onChanged: refresh, onNotice: (text: string) => showToast(text) };
  const retry = () => {
    setFailed(false);
    refresh();
  };

  return { lib, allowed, items, current, currentItem, nothing, others, shown, onlyHere, moving, full, move, view, setView, query, setQuery, sort, setSort, failed, retry, actions };
}

export type HomePageVM = ReturnType<typeof useHomePage>;
