"use client";

import { useTranslations } from "next-intl";
import type { KeySort } from "@/core/pattern/keyView";
import { HelpLink } from "../common/HelpLink";
import { KeyRow } from "../common/KeyRow";
import { sideStyles } from "../common/sideStyles";
import { useFormat } from "../common/useFormat";
import { cx, ui } from "../common/widgets";
import { Button, IconButton, Select } from "../kit";
import { SearchField } from "../common/SearchField";
import s from "./side.module.css";
import type { KeyPanelVM } from "./useKeyPanel";

export function KeyPanelView({ listRef, count, long, query, setQuery, view, sorts, change, highlight, groups, toggle, select, edit, duplicate, requestDelete, add, toggleHighlight }: KeyPanelVM) {
  const f = useFormat();
  const t = useTranslations("key");
  const tc = useTranslations("common");
  const row = ({ i, slot, title, sub, n, parts, unit, nth, on, idle }: KeyPanelVM["groups"][number]["entries"][number]) => (
    <KeyRow
      key={i} slot={slot} on={on} idle={idle} entry={i} hint={idle ? t("notUsedByAutofill") : t("rowTitle")} onPick={() => select(i)} onOpen={() => edit(i)}
      title={title} sub={sub} nth={nth + 1} count={n || parts ? f.number(n) : "—"} unit={t(`unit.${unit}`, { count: n })} parts={parts > 0 ? t("partials", { count: parts }) : undefined}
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
        <h3>{t("heading")}</h3>
        <HelpLink to="key#add" className={s.headHelp} />
        <span className={sideStyles.count}>{count ? t("count", { count }) : ""}</span>
        <span className={s.spacer} />
        <IconButton icon="eye" label={t("highlight")} pressed={highlight} testId="highlight-toggle" data-guide="highlight" onClick={toggleHighlight} />
        <Button variant="primary" size="sm" data-guide="add-key" onClick={add}>{t("add")}</Button>
      </div>
      {long && (
        <div className={s.keyTools} data-no-shortcuts data-testid="key-tools">
          <div className={s.keySearch}>
            <SearchField label={tc("searchFor.colours")} title={t("search")} value={query} onChange={(v) => setQuery(v)} />
          </div>
          <Select label={t("sortLabel")} title={t("sortLabel")} value={view.sort} onChange={(v) => change({ sort: v as KeySort })}>
            {sorts.map((id) => <option key={id} value={id}>{t(`sort.${id}`)}</option>)}
          </Select>
          <IconButton icon="group" label={t("group")} pressed={view.grouped} onClick={() => change({ grouped: !view.grouped })} />
        </div>
      )}
      <div ref={listRef} className={s.keyList} data-shrink data-testid="key-list">
        {!count && (
          <div className={s.empty}>
            <p>{t("empty")}</p>
            <p className={ui.hint}>{t("emptyHint")}</p>
            <Button variant="primary" onClick={add}>{t("add")}</Button>
          </div>
        )}
        {count > 0 && !groups.length && <p className={cx(ui.hint, s.noMatch)}>{t("noMatch")}</p>}
        {groups.map((g) =>
          g.kind === null ? g.entries.map(row) : (
            <section key={g.kind} data-key-group={g.kind}>
              <button type="button" className={sideStyles.groupHead} aria-expanded={g.open} onClick={() => toggle(g.kind!)}>
                <span className={cx(s.chevron, g.open && s.open)} />
                {t(`groups.${g.kind}`)}
                <span className={sideStyles.count}>{g.entries.length}</span>
              </button>
              {g.open && g.entries.map(row)}
            </section>
          ),
        )}
      </div>
    </>
  );
}
