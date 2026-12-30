"use client";

import { useTranslations } from "next-intl";
import { Async } from "../common/Async";
import { frame } from "../common/pageFrame";
import s from "./access.module.css";
import { Placeholder, Waiting } from "../kit";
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
        <p className={s.intro}>
          {t("intro")}
          <br />
          {t("rolesHint")}
        </p>
        <SearchField label={tc("searchFor.people")} title={t("search")} className={s.search} value={query} onChange={(v) => setQuery(v)} testId="access-search" />
        <Async data={list?.rows ?? null} failed={!!list && !list.rows} onRetry={retry} errorTitle={t("failed")} size="md" waiting={<Waiting height={312} />}
          isEmpty={(rows) => !rows.length} empty={<Placeholder size="sm" art="noMatch" title={t("none")} />}>
          {(rows) => (
            <ul className={s.list}>
              {rows.map((a) => <AccountRow key={a.id} account={a} onSaved={() => onSaved(a.id)} />)}
            </ul>
          )}
        </Async>
      </main>
    </div>
  );
}
