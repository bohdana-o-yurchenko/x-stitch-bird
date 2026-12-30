"use client";

import type { ReactNode } from "react";
import { Button, cx, IconButton, Tabs } from "../kit";
import { HelpLink } from "./HelpLink";
import s from "./listHead.module.css";

/**
 * The head of a main page's list (SPEC §15.83), the same on My designs and Projects: the title and how many · search ·
 * the order · Gallery | List · what's beside · + New. Every control is there from the first paint (disabled until the
 * list comes), so nothing in it moves as it does (B65). `page`: the list is the page (a brand on Floss, Special stitches), so its
 * name is the page's: an h1 of the page's size. `under`: a second row, the search and the order (Projects, My designs); the first
 * then has the name, the views and the button at every width.
 */
export function ListHead({ title, help, count, page, under, className, children }: { title: ReactNode; /** The help about what is listed ("projects#queue"): a "?" by the title. */ help?: string; /** How many are shown; null while loading (its place kept). */ count: number | null; page?: boolean; under?: ReactNode; className?: string; children: ReactNode }) {
  const Name = page ? "h1" : "h2";
  const row = (
    <div className={cx(s.head, page && s.page, !!under && s.first, !under && className)} data-list-head={under ? undefined : ""}>
      {/* the heading is called by the title alone, without the sign's words */}
      <Name>{title}</Name>
      <span className={s.count}>{count ?? ""}</span>
      {help && <HelpLink to={help} />}
      <span className={s.spacer} />
      {children}
    </div>
  );
  return under ? <div className={cx(s.two, className)} data-list-head>{row}<div className={s.under}>{under}</div></div> : row;
}

type ListView = "gallery" | "list";

/** The view switch's class: it doesn't shrink. */
export const viewSwitchClass = s.fixed;

/** Gallery | List, in the list's head. */
export function ViewSwitch({ value, onChange, label, labels, disabled, testId }: { value: ListView; onChange: (v: ListView) => void; label: string; labels: Record<ListView, string>; /** Until the list comes. */ disabled?: boolean; /** Prefix: `<testId>-gallery`, `<testId>-list`. */ testId: string }) {
  return (
    <Tabs mode="pressed" className={s.fixed} label={label} value={value} onChange={onChange} disabled={disabled}
      options={(["gallery", "list"] as const).map((v) => ({ value: v, label: labels[v], testId: `${testId}-${v}` }))} />
  );
}

/** The classes of the search box and of the order in the head: their widths, giving way in a narrow window. */
export const listSearchClass = s.search;
export const listOrderClass = s.order;

/**
 * The same on touch, under the page's name: the search, on a tablet the views beside it, and the filters behind one button,
 * which says what is chosen in them (`filter`: "DMC").
 */
export function TouchListHead({ search, views, filter, filterLabel, onFilters, disabled, testId }: { search: ReactNode; views?: ReactNode; filter?: string; /** The button's name while nothing is filtered. */ filterLabel: string; onFilters: () => void; disabled?: boolean; /** Of the filters' button. */ testId?: string }) {
  return (
    <div className={s.touch} data-list-head>
      <div className={s.grow}>{search}</div>
      {views}
      {filter ? <Button className={s.filter} size="lg" icon="filter" aria-label={`${filterLabel}: ${filter}`} disabled={disabled} testId={testId} onClick={onFilters}><span>{filter}</span></Button>
        : <IconButton size="lg" variant="soft" icon="filter" label={filterLabel} disabled={disabled} testId={testId} onClick={onFilters} />}
    </div>
  );
}
