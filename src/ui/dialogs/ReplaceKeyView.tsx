"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { KeyGroupHead } from "../common/KeyGroupHead";
import { KeyIcon } from "../common/KeyIcon";
import { KeyRow } from "../common/KeyRow";
import { sideStyles } from "../common/sideStyles";
import { useFormat } from "../common/useFormat";
import { Modal, cx, ui } from "../common/widgets";
import { SearchField } from "../common/SearchField";
import s from "./replaceKey.module.css";
import type { EntryListProps, EntryListVM, ReplaceKeyVM } from "./useReplaceKey";

export function ReplaceKeyView({ present, from, to, replace, fromEntry, toEntry, onClose, fromList, toList }: ReplaceKeyVM & { onClose: () => void; fromList: ReactNode; toList: ReactNode }) {
  const t = useTranslations("dialogs");
  return (
    <Modal icon="replace" title={t("replaceKeyTitle")} help="draw#replace-in-selection" wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("replace"), primary: true, disabled: !from || !to, onClick: replace }]}>
      {!present.length ? (
        <p className={ui.hint}>{t("replaceNothing")}</p>
      ) : (
        <div data-no-shortcuts>
          <div className={s.columns}>
            {fromList}
            {toList}
          </div>
          <div className={s.summary} data-testid="replace-summary">
            {fromEntry.slot && <KeyIcon slot={fromEntry.slot} size={22} />}
            <span>{fromEntry.title}</span>
            <span className={s.arrow} aria-hidden>→</span>
            {toEntry.slot ? <KeyIcon slot={toEntry.slot} size={22} /> : null}
            <span className={cx(!to && ui.hint)}>{to ? toEntry.title : t("replacePick")}</span>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** One of the two lists: the key's rows, a search box and kind groups once long; the arrows move the choice. */
export function EntryListView({ heading, entries, value, onConfirm, testId, empty, list, search, long, query, setQuery, move, searchKeys, pick, matches, groups }: EntryListProps & EntryListVM) {
  const f = useFormat();
  const t = useTranslations("key");
  const tc = useTranslations("common");
  const id = (k: number) => `${testId}-${k}`;

  const row = ({ k, slot, title, sub, n, unit }: EntryListVM["groups"][number]["rows"][number]) => (
    <KeyRow key={k} id={id(k)} role="option" aria-selected={k === value} data-entry={k} className={s.row} on={k === value} onClick={() => pick(k)} onDoubleClick={onConfirm}
      slot={slot} title={title} sub={sub}
      amount={n === undefined ? undefined : <>{f.number(n)}<div className={sideStyles.sub}>{t(`unit.${unit}`, { count: n })}</div></>} />
  );

  return (
    <div className={s.column} data-testid={testId}>
      <div className={s.heading}>{heading}</div>
      {long && <SearchField label={`${heading}: ${tc("searchFor.colours")}`} placeholder={tc("searchFor.colours")} title={t("search")} ref={search} value={query} onChange={(v) => setQuery(v)} onKeyDown={searchKeys} />}
      <div ref={list} className={s.list} role="listbox" tabIndex={0} aria-label={heading} aria-activedescendant={value ? id(value) : undefined} onKeyDown={move}>
        {!entries.length && empty && <p className={cx(ui.hint, s.empty)}>{empty}</p>}
        {entries.length > 0 && !matches && <p className={cx(ui.hint, s.empty)}>{t("noMatch")}</p>}
        {groups.map((g) =>
          g.kind === null ? g.rows.map(row) : (
            <section key={g.kind}>
              <KeyGroupHead label={t(`groups.${g.kind}`)} count={g.rows.length} className={s.groupHead} />
              {g.rows.map(row)}
            </section>
          ),
        )}
      </div>
    </div>
  );
}
