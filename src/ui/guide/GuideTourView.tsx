"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "../kit";
import s from "./guide.module.css";
import type { GuideTourVM } from "./useGuide";

const CARD_W = 460;

export function GuideTourView({ step, i, total, last, single, intro, keys, boxes, menus, card, cardRef, onClose, back, next }: GuideTourVM) {
  const g = useTranslations("guide");
  const locale = useLocale();
  const tags = { ...keys, b: (c: React.ReactNode) => <b>{c}</b>, hl: (c: React.ReactNode) => <mark className={s.hl}>{c}</mark> };
  const points = Object.keys((g.raw(`${step.id}.points`) as Record<string, string>) ?? {});
  return (
    <div className={s.layer} role="dialog" aria-modal="true" aria-label={g("title")} data-testid="guide">
      <svg className={s.shade} width="100%" height="100%" aria-hidden>
        <defs>
          <mask id="guide-holes">
            <rect width="100%" height="100%" fill="#fff" />
            {[...menus, ...boxes].map((r, n) => <rect key={n} x={r.x} y={r.y} width={r.w} height={r.h} rx={9} fill="#000" />)}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="#14100c" fillOpacity={0.62} mask="url(#guide-holes)" />
      </svg>
      {boxes.map((r, n) => <div key={n} className={s.ring} style={{ left: r.x, top: r.y, width: r.w, height: r.h }} />)}
      <div ref={cardRef} className={s.card} style={{ width: CARD_W, ...(card ? { left: card.left, top: card.top } : { visibility: "hidden" }) }}>
        <div className={s.count}>{single ? g("tipLabel") : g("count", { n: i + 1, total })}</div>
        <h3>{g(`${step.id}.title`)}</h3>
        <ul className={s.points}>
          {points.map((k) => <li key={k}>{g.rich(`${step.id}.points.${k}`, tags)}</li>)}
        </ul>
        {step.tip && <p className={s.tip}>{g.rich(`${step.id}.tip`, tags)}</p>}
        <div className={s.foot}>
          {!last && <button type="button" className={s.skip} onClick={onClose}>{g("skip")}</button>}
          <span className={s.spacer} />
          {i > 0 && <Button onClick={back}>{g("back")}</Button>}
          {step.link && <Button onClick={() => void window.open(`/${locale}${step.link}`, "_blank", "noopener")} testId="guide-link">{g("openCheck")}</Button>}
          <Button variant="primary" autoFocus onClick={next}>{!last ? g("next") : intro ? g("done.button") : g("gotIt")}</Button>
        </div>
      </div>
    </div>
  );
}
