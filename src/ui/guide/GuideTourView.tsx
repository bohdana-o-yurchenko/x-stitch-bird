"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button, Icon } from "../kit";
import s from "./guide.module.css";
import type { TourVM } from "./useTour";

const CARD_W = 460;

export function GuideTourView({ name, step, i, total, last, single, intro, keys, boxes, menus, card, cardRef, onClose, back, next }: TourVM & { /** The keys its texts mention, as this computer shows them. */ keys?: Record<string, string> }) {
  const g = useTranslations("guide");
  const locale = useLocale();
  const tags = { ...keys, b: (c: React.ReactNode) => <b>{c}</b>, hl: (c: React.ReactNode) => <b>{c}</b> };
  const points = Object.keys((g.raw(`${step.id}.points`) as Record<string, string>) ?? {});
  return (
    <div className={s.layer} role="dialog" aria-modal="true" aria-label={g(name)} data-testid="guide">
      <svg className={s.shade} width="100%" height="100%" aria-hidden>
        <defs>
          <mask id="guide-holes">
            <rect width="100%" height="100%" fill="#fff" />
            {[...menus, ...boxes].map((r, n) => <rect key={n} x={r.x} y={r.y} width={r.w} height={r.h} rx={9} fill="#000" />)}
          </mask>
        </defs>
        <rect width="100%" height="100%" className={s.dim} mask="url(#guide-holes)" />
      </svg>
      {boxes.map((r, n) => <div key={n} className={s.ring} style={{ left: r.x, top: r.y, width: r.w, height: r.h }} />)}
      <div ref={cardRef} className={s.card} style={{ width: CARD_W, ...(card ? { left: card.left, top: card.top } : { visibility: "hidden" }) }}>
        <header className={s.head}>
          <span className={s.sign}><Icon name={single ? "bulb" : last && intro ? "done" : "book"} /></span>
          <div>
            <div className={s.count}>{single ? g("tipLabel") : g("count", { n: i + 1, total })}</div>
            <h3 className={s.title}>{g(`${step.id}.title`)}</h3>
          </div>
        </header>
        <ul className={s.points}>
          {points.map((k) => <li key={k}>{g.rich(`${step.id}.points.${k}`, tags)}</li>)}
        </ul>
        {step.tip && <p className={s.tip}>{g.rich(`${step.id}.tip`, tags)}</p>}
        <div className={s.foot}>
          {!last && <Button onClick={onClose} testId="guide-skip">{g("skip")}</Button>}
          <span className={s.spacer} />
          {i > 0 && <Button onClick={back} testId="guide-back">{g("back")}</Button>}
          {step.link && <Button onClick={() => void window.open(`/${locale}${step.link}`, "_blank", "noopener")} testId="guide-link">{g("openCheck")}</Button>}
          <Button variant="primary" autoFocus onClick={next} testId="guide-next">{!last ? g("next") : intro ? g("done.button") : g("gotIt")}</Button>
        </div>
      </div>
    </div>
  );
}
