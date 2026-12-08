"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { lateOrders } from "@/core/stash/stash";
import { receiveOrders } from "@/editor/orders";
import { Link } from "@/i18n/navigation";
import { useChange } from "../projects/changes";
import { cx, ui } from "../common/widgets";
import { Icon } from "../common/Icon";
import { useStash } from "./useStash";
import s from "./stashManager.module.css";

/**
 * One quiet line when orders have been on their way for over two weeks (BACKLOG B61): *2 orders on their way since
 * 18 Nov — arrived?* — All received, or Review (the Shopping page; not there when on it). Hidden for this visit on ✕.
 */
export function LateOrders({ review = true }: { review?: boolean }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const locale = useLocale();
  const { items, level } = useStash();
  const run = useChange();
  const [now] = useState(() => Date.now());
  const [hidden, setHidden] = useState(false);
  if (hidden || level !== "use" || !items) return null;
  const late = lateOrders(items.values(), now);
  if (!late.length) return null;
  const since = Math.min(...late.map((i) => i.orderedAt ?? now));
  const date = since < now ? new Date(since).toLocaleDateString(locale, { day: "numeric", month: "short" }) : null;
  return (
    <div className={s.late} role="status" data-testid="late-orders">
      <Icon name="truck" size={14} />
      <span>{date ? t("lateSince", { n: late.length, date }) : t("late", { n: late.length })}</span>
      <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => void run(() => receiveOrders(late.map((i) => i.id)), () => tp("receivedAllToast", { n: late.length }))} data-testid="late-received">{tp("receivedAll")}</button>
      {review && <Link href="/shopping" className={cx(ui.btn, ui.sm, ui.ghost)}>{t("review")}</Link>}
      <button type="button" className={s.lateClose} onClick={() => setHidden(true)} aria-label={t("later")} title={t("later")}>✕</button>
    </div>
  );
}
