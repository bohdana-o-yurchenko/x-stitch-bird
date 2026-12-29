import { useTranslations } from "next-intl";
import { COUNT, DAYS, sewnAt, TODAY } from "./scene/flock";
import { cx, formatDate, formatNumber, Icon, type IconName } from "../kit";
import s from "./beside.module.css";

/*
 * What stands round the crosses, in words: each part lies over the picture of its scene (`data-scene`), from the point
 * that picture grows from. The counts are the design's own.
 */

/** Beside the files' names. */
export function FloatedCaptions({ className }: { className: string }) {
  const t = useTranslations("landing.picture");
  return (
    <div className={className} data-scene={4}>
      {(["app", "keeper", "maker"] as const).map((id) => <p key={id} className={cx(s.caption, s[id])}>{t(id)}</p>)}
    </div>
  );
}

/** The stork's four threads: which are there, which are ordered, which to buy. */
const FLOSS: readonly { code: string; state: "have" | "ordered" | "buy"; icon: IconName; skeins: number }[] = [
  { code: "DMC 310", state: "have", icon: "check", skeins: 2 },
  { code: "DMC 321", state: "have", icon: "check", skeins: 1 },
  { code: "DMC 739", state: "ordered", icon: "truck", skeins: 1 },
  { code: "DMC 3846", state: "buy", icon: "cart", skeins: 1 },
];
export function FlossStates({ className }: { className: string }) {
  const t = useTranslations("landing.picture");
  return (
    <div className={className} data-scene={5}>
      {FLOSS.map((f, i) => (
        <div key={f.code} className={cx(s.floss, f.state === "buy" && s.buy)} style={{ "--n": i } as React.CSSProperties}>
          <b>{f.code}</b>
          <span className={s.state}><Icon name={f.icon} />{t(f.state)}</span>
          <span className={s.muted}>{t("skeins", { n: f.skeins })}</span>
        </div>
      ))}
    </div>
  );
}

/** The project's own line under the half-sewn stork; the numbers go on as it is sewn (scene/page.ts). */
export function ProjectLine({ className, locale }: { className: string; locale: string }) {
  const t = useTranslations("landing.picture");
  const n = sewnAt(0.55), was = sewnAt(0), count = (v: number | string) => <span data-l="count">{v}</span>;
  return (
    <div className={className} data-scene={6}>
      <div className={s.project}>
        <div className={s.numbers}>
          <span><b className={s.done}>{count(formatNumber(n, locale))}</b> {t("of", { count: formatNumber(COUNT, locale) })} <b className={s.today}>+{count(formatNumber(n - was, locale))} {t("today")}</b></span>
          <span className={s.share}><b>{count(Math.round((n / COUNT) * 100))}</b><small> %</small></span>
        </div>
        <div className={s.bar} aria-hidden="true">
          <i data-l="count" className={s.was} style={{ width: `${(was / COUNT) * 100}%` }} />
          <i data-l="count" style={{ width: `${((n - was) / COUNT) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}

const MONTH = "2026-12", dayOf = (d: number) => `${MONTH}-${String(d).padStart(2, "0")}`;
/** December 2026, from its first day, a Tuesday: a day with crosses has its picture and their count. */
export function MonthGrid({ className, locale }: { className: string; locale: string }) {
  const t = useTranslations("landing.picture");
  const sewn = new Map(DAYS.map((d) => [d.day, d.crosses.length]));
  return (
    <div className={className} data-scene={7}>
      <div className={s.month} role="img" aria-label={t("month", { month: `${formatDate(MONTH, "monthName", locale)} 2026` })}>
        <div className={s.monthHead}>
          <b>{formatDate(MONTH, "monthName", locale)} 2026</b>
          <span className={s.muted}>{t("total", { n: COUNT, count: formatNumber(COUNT, locale) })}</span>
        </div>
        <div className={s.days}>
          {[7, 8, 9, 10, 11, 12, 13].map((d) => <i key={d}>{formatDate(dayOf(d), "weekdayShort", locale)}</i>)}
          {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
            const n = sewn.get(d);
            return (
              <span key={d} className={cx(s.day, !n && s.empty, d === TODAY && s.now)} style={d === 1 ? { gridColumnStart: 2 } : undefined}>
                <span className={s.date}><span>{d}</span>{d === TODAY && <Icon name="check" size="sm" />}</span>
                {n && <span className={s.picture} />}
                {n && <b>{formatNumber(n, locale)}</b>}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

