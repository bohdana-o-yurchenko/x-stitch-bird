"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { byDesigner, type DesignSort } from "@/core/pattern/designList";
import type { PatternSummary } from "@/editor/types";
import { Async } from "../common/Async";
import { EmptyState } from "../common/EmptyState";
import { ListHead, listSearchClass, ViewSwitch } from "../common/ListHead";
import { listRowsClass } from "../common/ListRow";
import { TopCards } from "../common/Tiles";
import { frame } from "../common/pageFrame";
import { Button, Card, cx, RowsSkeleton, Select, TileGridSkeleton } from "../kit";
import { SearchField } from "../common/SearchField";
import { HomeFooter } from "./HomeHeader";
import type { HomePageVM } from "./useHomePage";
import s from "./home.module.css";

type Props = HomePageVM & {
  /** The card of one to go on with. */
  topCard: (p: PatternSummary) => ReactNode;
  /** Start something new, from an empty page and from the list's head. */
  emptyActions: ReactNode;
  newMenu: ReactNode;
  card: (p: PatternSummary) => ReactNode;
  row: (p: PatternSummary) => ReactNode;
};

export function HomeView({ answered, items, onTop, nothing, shown, onlyHere, moving, full, move, view, setView, query, setQuery, sort, setSort, failed, retry, topCard, emptyActions, newMenu, card, row }: Props) {
  const t = useTranslations("home");
  const tAll = useTranslations();
  const q = query.trim();
  const waiting = view === "gallery" ? <TileGridSkeleton /> : <RowsSkeleton thumb={52} height={68} />;
  // the cards on top come from the list: until it answers, only its place
  if (!answered) return <div className={frame.page}><main className={frame.main} aria-busy="true">{waiting}</main></div>;
  return (
    <div className={frame.page}>

      <main className={frame.main}>
        {/* as on Projects: the last worked on, whatever is searched below, where they are listed too */}
        {onTop.length > 0 && <TopCards>{onTop.map(topCard)}</TopCards>}

        {nothing ? (
          <EmptyState testId="home-empty" title={t("emptyTitle")} hint={t("emptyHint")}>
            {emptyActions}
          </EmptyState>
        ) : (
          <section>
            {/* as Projects' head (SPEC §15.83): the title and how many, search, the order, the view, what's beside, + New */}
            <ListHead title={t("all")} help="patterns#my-patterns" count={items ? shown.length : null}>
              <SearchField label={tAll("common.searchFor.designs")} className={listSearchClass} value={query} onChange={(v) => setQuery(v)} disabled={!items} testId="home-search" />
              <Select label={t("sort")} value={sort} onChange={(v) => setSort(v as DesignSort)} disabled={!items} testId="home-sort">
                <option value="recent">{t("sortRecent")}</option>
                <option value="name">{t("sortName")}</option>
                <option value="designer">{t("sortDesigner")}</option>
              </Select>
              <ViewSwitch value={view} onChange={setView} label={t("view")} labels={{ gallery: t("viewGallery"), list: t("viewList") }} testId="home-view" />
              {newMenu}
            </ListHead>
            <Async data={items} failed={failed} onRetry={retry} errorTitle={t("listFailed")}
              skeleton={waiting}>
              {() => (<>
              {/* this browser's ones, to move: with the list, not pushing it down after */}
              {onlyHere.length > 0 && (
                <div className={cx(s.banner, s.listNote)} data-testid="home-move">
                  <p>{full ? t("accountFull", { max: full }) : t("onlyHere", { count: onlyHere.length })}</p>
                  <Button variant="primary" size="sm" disabled={!!moving} onClick={() => void move()}>
                    {moving ? t("moving", { done: moving.done, count: moving.count }) : t("move")}
                  </Button>
                </div>
              )}
              <div className={s.groups}>
                {(sort === "designer" ? byDesigner(shown, t("noDesigner")) : [{ key: "", title: null, items: shown }]).map((g) => {
                  const list = view === "list"
                    ? <div className={g.title ? undefined : listRowsClass}>{g.items.map(row)}</div>
                    : <div className={frame.grid}>{g.items.map(card)}</div>;
                  return g.title ? <Card key={g.key} title={g.title} meta={String(g.items.length)} flush={view === "list"} testId="designer-group">{list}</Card> : <div key={g.key}>{list}</div>;
                })}
              </div>
            </>)}
            </Async>
            {q && !shown.length && <EmptyState title={t("noMatch")} />}
          </section>
        )}
      </main>
      <HomeFooter />
    </div>
  );
}
