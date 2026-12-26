"use client";

import { useTranslations } from "next-intl";
import { ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { Async } from "../common/Async";
import { frame } from "../common/pageFrame";
import s from "./access.module.css";
import { RowsSkeleton } from "../kit";
import { SearchField } from "../common/SearchField";
import { AccountRow } from "./AccountRow";
import type { AccessVM } from "./useAccessPage";

export function AccessView({ query, setQuery, list, retry, onSaved }: AccessVM) {
  const t = useTranslations("accessPage");
  const tc = useTranslations("common");
  return (
    <div className={frame.page}>
      <main className={s.main} data-testid="access-page">
        <h1 className={s.title}>{t("title")}</h1>
        <p className={ui.hint}>{t("intro")}</p>
        <SearchField label={tc("searchFor.people")} title={t("search")} className={s.search} value={query} onChange={(v) => setQuery(v)} testId="access-search" />
        {!list || !list.rows ? (
          <Async data={null} failed={!!list && !list.rows} onRetry={retry} errorTitle={t("failed")} skeleton={<RowsSkeleton rows={6} height={52} />}>
            {() => null}
          </Async>
        ) : list.rows.length === 0 ? (
          <p className={ui.hint}>{t("none")}</p>
        ) : (
          <ul className={s.list}>
            {list.rows.map((a) => <AccountRow key={a.id} account={a} onSaved={() => onSaved(a.id)} />)}
          </ul>
        )}
      </main>
      <HomeFooter />
    </div>
  );
}
