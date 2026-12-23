"use client";

import { useLocale, useTranslations } from "next-intl";
import { Icon } from "../common/Icon";
import { helpHref } from "../help/help";
import { Button, Checkbox, IconButton, buttonClass } from "../kit";
import s from "./tips.module.css";
import type { TipCardVM } from "./useTipOfTheDay";

export function TipCardView({ tip, i, count, values, spot, daily, showMe, go, onClose, toggleDaily }: TipCardVM) {
  const t = useTranslations("tips");
  const locale = useLocale();
  const text = tip && t.rich(`items.${tip.id}`, { ...values, b: (c) => <b className={s.ui}>{c}</b>, k: (c) => <kbd className={s.key}>{c}</kbd> });

  return (
    <>
      {spot && (
        <div className={s.spots} aria-hidden>
          {spot.map((b, n) => <div key={n} className={s.ring} style={{ left: b.x, top: b.y, width: b.w, height: b.h }} />)}
        </div>
      )}
      <aside className={s.card} role="dialog" aria-label={t("title")} data-testid="tip-card" data-tip={tip?.id}>
        <div className={s.head}>
          <span className={s.kicker}><Icon name="bulb" size={15} /> {t("title")}</span>
          <IconButton label={t("close")} onClick={onClose}>✕</IconButton>
        </div>
        {tip ? <p className={s.text}>{text}</p> : <p className={s.text}>{t("none")}</p>}
        {tip && (
          <div className={s.actions}>
            {tip.show && <Button variant="primary" size="sm" testId="tip-show" onClick={showMe}>{t("showMe")}</Button>}
            <a className={buttonClass({ size: "sm" })} href={helpHref(locale, tip.help)} target="_blank" rel="noopener" data-testid="tip-more">{t("more")} ↗</a>
            <span className={s.spacer} />
            {count > 1 && (
              <span className={s.nav}>
                <IconButton label={t("prev")} onClick={() => go(-1)}>‹</IconButton>
                <span className={s.count}>{i + 1} / {count}</span>
                <IconButton label={t("next")} testId="tip-next" onClick={() => go(1)}>›</IconButton>
              </span>
            )}
          </div>
        )}
        <Checkbox onChange={toggleDaily} checked={daily} testId="tip-daily" className={s.daily}>
          {t("daily")}
        </Checkbox>
      </aside>
    </>
  );
}
