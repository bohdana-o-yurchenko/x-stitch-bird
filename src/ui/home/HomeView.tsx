"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { byDesigner, type DesignSort } from "@/core/pattern/designList";
import type { PatternSummary } from "@/editor/types";
import { Async } from "../common/Async";
import { ListHead, listOrderClass, listSearchClass, ViewSwitch } from "../common/ListHead";
import { TopCards, Tiles } from "../common/Tiles";
import { frame } from "../common/pageFrame";
import { Group } from "../common/Group";
import { Button, Notice, Placeholder, Select, Waiting } from "../kit";
import { SearchField } from "../common/SearchField";
import type { HomePageVM } from "./useHomePage";
import s from "./home.module.css";

type Props = HomePageVM & {
  /** The card of one to go on with. */
  topCard: (p: PatternSummary, i: number) => ReactNode;
  /** Start something new, from an empty page and from the list's head. */
  emptyActions: ReactNode;
  newMenu: ReactNode;
  card: (p: PatternSummary) => ReactNode;
  row: (p: PatternSummary) => ReactNode;
};

export function HomeView({ open, setOpen, answered, items, onTop, nothing, shown, onlyHere, moving, full, move, view, setView, query, setQuery, sort, setSort, failed, retry, topCard, emptyActions, newMenu, card, row }: Props) {
  const t = useTranslations("home");
  const tAll = useTranslations();
  const q = query.trim();
  // the cards on top come from the list: until it answers, only its place
  if (!answered) return <div className={frame.page}><main className={s.main} aria-busy="true"><Waiting /></main></div>;
  return (
    <div className={frame.page}>

      <main className={s.main}>
        {/* as on Projects: the last worked on, whatever is searched below, where they are listed too */}
        {onTop.length > 0 && <TopCards>{onTop.map(topCard)}</TopCards>}

        {nothing ? (
          <Placeholder testId="home-empty" title={t("emptyTitle")} hint={t("emptyHint")}>
            {emptyActions}
          </Placeholder>
        ) : (
          <section className={s.all}>
            {/* as Projects' head (SPEC §15.83): the title and how many, search, the order, the view, what's beside, + New */}
            <ListHead title={t("all")} help="patterns#my-patterns" count={items ? shown.length : null}>
              <SearchField label={tAll("common.searchFor.designs")} className={listSearchClass} value={query} onChange={(v) => setQuery(v)} disabled={!items} testId="home-search" />
              <Select className={listOrderClass} label={t("sort")} value={sort} onChange={(v) => setSort(v as DesignSort)} disabled={!items} testId="home-sort">
                <option value="recent">{t("sortRecent")}</option>
                <option value="name">{t("sortName")}</option>
                <option value="designer">{t("sortDesigner")}</option>
              </Select>
              <ViewSwitch value={view} onChange={setView} label={t("view")} labels={{ gallery: t("viewGallery"), list: t("viewList") }} disabled={!items} testId="home-view" />
              {newMenu}
            </ListHead>
            <Async data={items} failed={failed} onRetry={retry} errorTitle={t("listFailed")} size="md">
              {() => (q && !shown.length ? (
                <Placeholder size="sm" testId="home-none" title={t("noMatch")} hint={t("noMatchHint")}><Button onClick={() => setQuery("")}>{t("clearFilters")}</Button></Placeholder>
              ) : <>
              {/* this browser's ones, to move: with the list, not pushing it down after */}
              {onlyHere.length > 0 && (
                <Notice className={s.listNote} testId="home-move" action={<Button variant="primary" busy={!!moving} onClick={() => void move()}>{moving ? t("moving", { done: moving.done, count: moving.count }) : t("move")}</Button>}>
                  {full ? t("accountFull", { max: full }) : t("onlyHere", { count: onlyHere.length })}
                </Notice>
              )}
              <div className={s.groups}>
                {(sort === "designer" ? byDesigner(shown, t("noDesigner")) : [{ key: "", title: null, items: shown }]).map((g) => {
                  const list = view === "list"
                    ? <div>{g.items.map(row)}</div>
                    : <Tiles>{g.items.map(card)}</Tiles>;
                  return g.title ? <Group key={g.key} beside title={g.title} count={g.items.length} open={open(g.key)} onToggle={(to) => setOpen(g.key, to)} testId="designer-group">{list}</Group> : <div key={g.key}>{list}</div>;
                })}
              </div>
            </>)}
            </Async>
          </section>
        )}
      </main>
    </div>
  );
}
