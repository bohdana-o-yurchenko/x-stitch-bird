"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { KeyIcon } from "../common/KeyIcon";
import { KeyRow } from "../common/KeyRow";
import { useFormat } from "../common/useFormat";
import { Modal, cx, ui } from "../common/widgets";
import { Icon, Placeholder } from "../kit";
import { SearchField } from "../common/SearchField";
import s from "./replaceKey.module.css";
import type { EntryListProps, EntryListVM, ReplaceKeyVM } from "./useReplaceKey";

export function ReplaceKeyView({ present, from, to, replace, fromEntry, toEntry, onClose, fromList, toList }: ReplaceKeyVM & { onClose: () => void; fromList: ReactNode; toList: ReactNode }) {
  const t = useTranslations("dialogs");
  return (
    <Modal icon="replace" title={t("replaceKeyTitle")} help="draw#replace-in-selection" wide={!!present.length} onClose={onClose}
      buttons={present.length ? [{ label: t("cancel") }, { label: t("replace"), primary: true, disabled: !from || !to, onClick: replace }] : [{ label: t("close") }]}>
      {!present.length ? (
        <Placeholder size="sm" title={t("replaceNothing")} />
      ) : (
        <div data-no-shortcuts>
          <div className={s.columns}>
            {fromList}
            {toList}
          </div>
          <div className={s.summary} data-testid="replace-summary">
            {fromEntry.slot && <KeyIcon slot={fromEntry.slot} size={36} />}
            <span>{fromEntry.title}</span>
            <Icon name="right" size="sm" className={s.arrow} />
            {toEntry.slot ? <KeyIcon slot={toEntry.slot} size={36} /> : null}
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

  const row = ({ k, slot, title, type, strands, name, n, unit }: EntryListVM["groups"][number]["rows"][number]) => (
    <KeyRow key={k} optionId={id(k)} entry={k} on={k === value} onPick={() => pick(k)} onOpen={onConfirm} slot={slot} title={title} type={type} strands={strands} name={name}
      count={n === undefined ? undefined : f.number(n)} unit={t(`unit.${unit}`, { count: n ?? 0 })} />
  );

  return (
    <div className={s.column} data-testid={testId}>
      <div className={s.heading}>{heading}</div>
      {long && <SearchField label={`${heading}: ${tc("searchFor.colours")}`} placeholder={tc("searchFor.colours")} title={t("search")} ref={search} value={query} onChange={(v) => setQuery(v)} onKeyDown={searchKeys} />}
      <div ref={list} className={s.list} role="listbox" tabIndex={0} aria-label={heading} aria-activedescendant={value ? id(value) : undefined} onKeyDown={move}>
        {!entries.length && empty && <Placeholder size="sm" title={empty} />}
        {entries.length > 0 && !matches && <Placeholder size="sm" art="noMatch" title={t("noMatch")} />}
        {groups.map((g) =>
          g.kind === null ? g.rows.map(row) : (
            <section key={g.kind}>
              <p className={s.groupHead}>{t(`groups.${g.kind}`)} <span>{g.rows.length}</span></p>
              {g.rows.map(row)}
            </section>
          ),
        )}
      </div>
    </div>
  );
}
