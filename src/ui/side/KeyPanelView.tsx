"use client";

import { useTranslations } from "next-intl";
import type { KeySort } from "@/core/pattern/keyView";
import { HelpLink } from "../common/HelpLink";
import { Icon } from "../common/Icon";
import { KeyRow } from "../common/KeyRow";
import { sideStyles } from "../common/sideStyles";
import { useFormat } from "../common/useFormat";
import { DeleteButton, cx, ui } from "../common/widgets";
import { Button, IconButton, SearchField, Select } from "../kit";
import s from "./side.module.css";
import type { KeyPanelVM } from "./useKeyPanel";

export function KeyPanelView({ listRef, count, long, query, setQuery, view, sorts, change, highlight, groups, toggle, select, edit, duplicate, requestDelete, add, toggleHighlight }: KeyPanelVM) {
  const f = useFormat();
  const t = useTranslations("key");
  const tc = useTranslations("common");
  const row = ({ i, slot, title, sub, n, parts, unit, nth, on, idle }: KeyPanelVM["groups"][number]["entries"][number]) => (
    <KeyRow
      key={i} slot={slot} on={on} className={idle ? sideStyles.idleEntry : undefined} textTestId="key-entry-text"
      role="button" tabIndex={0} data-entry={i} tooltip={idle ? t("notUsedByAutofill") : t("rowTitle")}
      onClick={() => select(i)} onDoubleClick={() => edit(i)} onKeyDown={(ev) => ev.key === "Enter" && select(i)}
      title={<>{title}{nth < 9 && <span className={s.shortcut}>{nth + 1}</span>}</>}
      sub={sub}
      amount={<>
        {n || parts ? f.number(n) : "—"}
        {parts > 0 && <div className={sideStyles.sub}>{t("partials", { count: parts })}</div>}
        <div className={sideStyles.sub}>{t(`unit.${unit}`, { count: n })}</div>
      </>}
      actions={
        <div className={sideStyles.actions} data-testid="key-entry-actions">
          <IconButton label={t("duplicate")} onClick={(ev) => { ev.stopPropagation(); duplicate(i); }}><Icon name="duplicate" size={16} /></IconButton>
          <IconButton label={t("edit")} onClick={(ev) => { ev.stopPropagation(); edit(i); }}><Icon name="pencil" size={16} /></IconButton>
          <DeleteButton label={t("delete")} onClick={() => requestDelete(i)} />
        </div>
      }
    />
  );
  return (
    <>
      <div className={s.keyHead}>
        <h3>{t("heading")}</h3>
        <HelpLink to="key#add" className={s.headHelp} />
        <span className={sideStyles.count}>{count ? t("count", { count }) : ""}</span>
        <span className={s.spacer} />
        <IconButton kind="tool" label={t("highlight")} pressed={highlight} testId="highlight-toggle" data-guide="highlight" onClick={toggleHighlight}><Icon name="highlight" size={18} /></IconButton>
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
          <IconButton kind="tool" label={t("group")} pressed={view.grouped} onClick={() => change({ grouped: !view.grouped })}><Icon name="group" size={17} /></IconButton>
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
