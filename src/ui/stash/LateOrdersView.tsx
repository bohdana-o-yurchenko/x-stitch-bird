"use client";

import { useLocale, useTranslations } from "next-intl";
import { Icon } from "../common/Icon";
import s from "./stashManager.module.css";
import { Button, formatDate } from "../kit";

/**
 * One quiet line when orders have been on their way for over two weeks (BACKLOG B61): *2 orders on their way since
 * 18 Nov — arrived?* — All received. Hidden for this visit on ✕.
 */
export function LateOrdersView({ n, since, onReceiveAll, onHide }: { n: number; since: number | null; onReceiveAll: () => void; onHide: () => void }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const locale = useLocale();
  const date = since !== null ? formatDate(since, "dayShort", locale) : null;
  return (
    <div className={s.late} role="status" data-testid="late-orders">
      <Icon name="truck" size={14} />
      <span>{date ? t("lateSince", { n, date }) : t("late", { n })}</span>
      <Button size="sm" onClick={onReceiveAll} testId="late-received">{tp("receivedAll")}</Button>
      <button type="button" className={s.lateClose} onClick={onHide} aria-label={t("later")} title={t("later")}>✕</button>
    </div>
  );
}
