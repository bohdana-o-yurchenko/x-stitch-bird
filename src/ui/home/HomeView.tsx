"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { DesignSort } from "@/core/pattern/designList";
import type { PatternSummary } from "@/editor/types";
import { Async } from "../common/Async";
import { FiltersButton } from "../common/FiltersButton";
import { ListHead, listOrderClass, listSearchClass, ViewSwitch } from "../common/ListHead";
import { ListPage } from "../common/ListPage";
import { PanelPart, PanelTitle } from "../common/SidePanel";
import { Tiles } from "../common/Tiles";
import { frame } from "../common/pageFrame";
import { Group } from "../common/Group";
import { Button, Notice, Placeholder, Select, Tree, Waiting } from "../kit";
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

export function HomeView({ open, setOpen, clear, ready, groups, designer, designers, items, onTop, nothing, shown, onlyHere, moving, full, move, view, setView, query, setQuery, sort, setSort, failed, retry, topCard, emptyActions, newMenu, card, row }: Props) {
  const t = useTranslations("home");
  const tAll = useTranslations();
  if (ready && (nothing || !items))
    return (
      <div className={frame.page}>
        <main className={frame.main}>
          <Async data={items} failed={failed} onRetry={retry} errorTitle={t("listFailed")} size="md">
            {() => <Placeholder testId="home-empty" title={t("emptyTitle")} hint={t("emptyHint")}>{emptyActions}</Placeholder>}
          </Async>
        </main>
      </div>
    );

  const some = (list: PatternSummary[]) => (view === "list" ? <div>{list.map(row)}</div> : <div className={s.tiles}><Tiles>{list.map(card)}</Tiles></div>);
  const tree = <Tree label={t("designers")} nodes={designers} testId="designer-nav" />;
  return (
    <ListPage filters navLabel={t("designers")} asideLabel={t("lastOnes")} asideHeight={176}
      nav={<PanelPart>{tree}</PanelPart>}
      head={
        // as Projects' head (SPEC §15.83)
        <ListHead page title={designer ?? t("all")} help="patterns#my-patterns" count={ready ? shown.length : null} under={<>
          <FiltersButton label={t("designers")} chosen={designer ?? t("allDesigners")}>{tree}</FiltersButton>
          <SearchField label={tAll("common.searchFor.designs")} className={listSearchClass} value={query} onChange={(v) => setQuery(v)} disabled={!ready} testId="home-search" />
          <Select className={listOrderClass} label={t("sort")} value={sort} onChange={(v) => setSort(v as DesignSort)} disabled={!ready} testId="home-sort">
            <option value="designer">{t("sortDesigner")}</option>
            <option value="recent">{t("sortRecent")}</option>
            <option value="name">{t("sortName")}</option>
          </Select>
        </>}>
          <ViewSwitch value={view} onChange={setView} label={t("view")} labels={{ gallery: t("viewGallery"), list: t("viewList") }} disabled={!ready} testId="home-view" />
          {newMenu}
        </ListHead>
      }
      aside={ready && onTop.length ? onTop.map((p, i) => (
        <PanelPart key={p.id}>
          {!i && <PanelTitle icon="edit">{t("lastOnes")}</PanelTitle>}
          {topCard(p, i)}
        </PanelPart>
      )) : <PanelPart><PanelTitle icon="edit">{t("lastOnes")}</PanelTitle></PanelPart>}>
      {!ready ? <div aria-busy="true"><Waiting /></div> : !shown.length ? (
        <Placeholder art="noMatch" testId="home-none" title={t("noMatch")} hint={query.trim() ? t("noMatchHint") : undefined}><Button onClick={clear}>{t("clearFilters")}</Button></Placeholder>
      ) : (
        <div className={s.groups}>
          {/* this browser's ones, to move: with the list, not pushing it down after */}
          {onlyHere.length > 0 && (
            <Notice size="sm" testId="home-move" action={<Button size="sm" busy={!!moving} onClick={() => void move()}>{moving ? t("moving", { done: moving.done, count: moving.count }) : t("move")}</Button>}>
              {full ? t("accountFull", { max: full }) : t("onlyHere", { count: onlyHere.length })}
            </Notice>
          )}
          {groups ? groups.map((g) => (
            <div key={g.key} data-group={g.key}>
              <Group list testId="designer-group" title={g.title} count={g.items.length} open={open(g.key)} onToggle={(to) => setOpen(g.key, to)}>{some(g.items)}</Group>
            </div>
          )) : some(shown)}
        </div>
      )}
    </ListPage>
  );
}
