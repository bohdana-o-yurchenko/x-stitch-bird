"use client";

import { useLocale, useTranslations } from "next-intl";
import { helpHref } from "../help/help";
import { Button, buttonClass, Check, Icon, IconButton, Placeholder } from "../kit";
import s from "./tips.module.css";
import type { TipCardVM } from "./useTipOfTheDay";

export function TipCardView({ tip, i, count, values, spot, daily, showMe, go, onClose, toggleDaily }: TipCardVM) {
  const t = useTranslations("tips");
  const locale = useLocale();
  const text = tip && t.rich(`items.${tip.id}`, { ...values, b: (c) => <b>{c}</b>, k: (c) => <kbd className={s.key}>{c}</kbd> });

  return (
    <>
      {spot && (
        <div className={s.spots} aria-hidden>
          {spot.map((b, n) => <div key={n} className={s.ring} style={{ left: b.x, top: b.y, width: b.w, height: b.h }} />)}
        </div>
      )}
      <aside className={s.card} role="dialog" aria-label={t("title")} data-testid="tip-card" data-tip={tip?.id}>
        <header className={s.head}>
          <span className={s.sign}><Icon name="bulb" /></span>
          <h2 className={s.title}>{t("title")}</h2>
          <IconButton icon="x" label={t("close")} className={s.close} onClick={onClose} />
        </header>
        {tip ? <p className={s.text}>{text}</p> : <Placeholder size="sm" art="done" title={t("none")} hint={t("noneHint")} />}
        {tip && (
          <div className={s.actions}>
            {tip.show && <Button variant="primary" size="sm" testId="tip-show" onClick={showMe}>{t("showMe")}</Button>}
            <a className={buttonClass({ size: "sm" })} href={helpHref(locale, tip.help)} target="_blank" rel="noopener" data-testid="tip-more">{t("more")}</a>
            <span className={s.spacer} />
            {count > 1 && (
              <span className={s.nav}>
                <IconButton icon="back" size="sm" label={t("prev")} onClick={() => go(-1)} />
                <span className={s.count}>{i + 1} / {count}</span>
                <IconButton icon="right" size="sm" label={t("next")} testId="tip-next" onClick={() => go(1)} />
              </span>
            )}
          </div>
        )}
        <Check onChange={toggleDaily} checked={daily} testId="tip-daily">
          {t("daily")}
        </Check>
      </aside>
    </>
  );
}
