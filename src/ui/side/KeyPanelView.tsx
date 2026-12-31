"use client";

import { useTranslations } from "next-intl";
import type { KeySort } from "@/core/pattern/keyView";
import { HelpLink } from "../common/HelpLink";
import { KeyRow } from "../common/KeyRow";
import { useFormat } from "../common/useFormat";
import { Button, Icon, IconButton, Moving, Placeholder, Room, Select } from "../kit";
import { SearchField } from "../common/SearchField";
import s from "./side.module.css";
import type { KeyPanelVM } from "./useKeyPanel";

export function KeyPanelView({ listRef, entries, shownAs, count, long, query, setQuery, view, sorts, change, highlight, groups, toggle, select, edit, duplicate, requestDelete, add, toggleHighlight }: KeyPanelVM) {
  const f = useFormat();
  const t = useTranslations("key");
  const tc = useTranslations("common");
  const row = ({ i, slot, title, type, strands, name, n, parts, unit, nth, on, idle }: KeyPanelVM["groups"][number]["entries"][number]) => (
    <KeyRow
      key={i} slot={slot} on={on} idle={idle} entry={i} moveAs={`key ${i}`} hint={idle ? t("notUsedByAutofill") : undefined} onPick={() => select(i)}
      title={title} type={type} strands={strands} name={name} nth={nth + 1} count={n || parts ? f.number(n) : "—"} unit={t(`unit.${unit}`, { count: n })} parts={parts > 0 ? t("partials", { count: parts }) : undefined}
      actions={<>
        <IconButton icon="duplicate" size="sm" label={t("duplicate")} onClick={() => duplicate(i)} />
        <IconButton icon="edit" size="sm" label={t("edit")} onClick={() => edit(i)} />
        <IconButton icon="trash" size="sm" label={t("delete")} variant="danger" onClick={() => requestDelete(i)} />
      </>}
    />
  );
  return (
    <>
      <div className={s.keyHead}>
        <h3 className={s.title}>{t("heading")}</h3>
        <span className={s.count} title={t("count", { count })}>{count ? f.number(count) : ""}</span>
        <HelpLink to="key#add" />
        <span className={s.spacer} />
        <IconButton icon="eye" label={t("highlight")} pressed={highlight} testId="highlight-toggle" data-guide="highlight" onClick={toggleHighlight} />
        <Button variant="primary" data-guide="add-key" onClick={add}>{t("add")}</Button>
      </div>
      {long && (
        <div className={s.keyTools} data-no-shortcuts data-testid="key-tools">
          <SearchField className={s.keySearch} label={tc("searchFor.colours")} title={t("search")} value={query} onChange={(v) => setQuery(v)} />
          <Select label={t("sortLabel")} title={t("sortLabel")} value={view.sort} onChange={(v) => change({ sort: v as KeySort })}>
            {sorts.map((id) => <option key={id} value={id}>{t(`sort.${id}`)}</option>)}
          </Select>
          <IconButton icon="group" label={t("group")} pressed={view.grouped} onClick={() => change({ grouped: !view.grouped })} />
        </div>
      )}
      <div ref={listRef} className={s.keyList} data-shrink data-testid="key-list">
        {!count && <Placeholder size="sm" title={t("empty")} hint={t("emptyHint")}><Button variant="primary" onClick={add}>{t("add")}</Button></Placeholder>}
        {count > 0 && !groups.length && <Placeholder size="sm" art="noMatch" title={t("noMatch")} />}
        <Moving by={entries} view={shownAs}>
        {groups.map((g) =>
          g.kind === null ? g.entries.map(row) : (
            <section key={g.kind} data-key-group={g.kind}>
              <button type="button" data-move={`kind ${g.kind}`} className={s.kindHead} aria-expanded={g.open} onClick={() => toggle(g.kind!)}>
                <Icon name={g.open ? "down" : "right"} size="sm" />
                <span className={s.words}>{t(`groups.${g.kind}`)}</span>
                <span>{g.entries.length}</span>
              </button>
              <Room open={g.open}><div>{g.entries.map(row)}</div></Room>
            </section>
          ),
        )}
        </Moving>
      </div>
    </>
  );
}
