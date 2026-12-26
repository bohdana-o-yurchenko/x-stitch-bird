"use client";

import { useCallback, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useFormat } from "../common/useFormat";
import s from "./charts.module.css";
import { cx, formatDate, formatNumber } from "../kit";

/*
 * Small SVG graphs drawn by the app (SPEC §15.74), no library: thin marks, a quiet grid. As wide as their place. What is
 * pointed at (on touch: tapped; a second tap puts it away) says its day and number in a bubble; a screen reader has the
 * same numbers in a table. Days are "YYYY-MM-DD"; the x scale is calendar time.
 */

const H = 240, PAD = { l: 52, r: 12, t: 24, b: 28 };
/** The bubble is about so wide: near a side it grows inward, so the graph doesn't cut it. */
const BUBBLE = 80;
const ms = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** Round, readable ticks for 0…max. */
function ticks(max: number, n = 4): number[] {
  if (max <= 0) return [0];
  const raw = max / n, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= raw)!;
  return Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
}
const short = (n: number, locale: string) => (n >= 100_000 ? `${formatNumber(Math.round(n / 1000), locale)}k` : formatNumber(Math.round(n), locale));

/** The chart's width, kept up to date as its box changes. */
function useWidth() {
  const [w, setW] = useState(640);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    observer.current = new ResizeObserver(([e]) => e && setW(Math.max(260, Math.round(e.contentRect.width))));
    observer.current.observe(el);
  }, []);
  return { ref, w };
}

/** What is pointed at: the nearest one under the mouse, or tapped; tapped again, none. */
function usePointed(near: (x: number) => number) {
  const [at, setAt] = useState<number | null>(null);
  const over = (e: PointerEvent<SVGSVGElement>) => near(e.clientX - e.currentTarget.getBoundingClientRect().left);
  return {
    at,
    on: {
      onPointerMove: (e: PointerEvent<SVGSVGElement>) => { if (e.pointerType === "mouse") setAt(over(e)); },
      onPointerDown: (e: PointerEvent<SVGSVGElement>) => { if (e.pointerType !== "mouse") { const i = over(e); setAt((was) => (was === i ? null : i)); } },
      onPointerLeave: (e: PointerEvent<SVGSVGElement>) => { if (e.pointerType === "mouse") setAt(null); },
    },
  };
}

function Bubble({ left, top, width, children }: { left: number; top: number; width: number; children: ReactNode }) {
  return <div className={cx(s.bubble, left < BUBBLE && s.start, left > width - BUBBLE && s.end, top < 64 && s.below)} style={{ left, top }}>{children}</div>;
}

/** The graph's numbers, for a screen reader. */
function Numbers({ label, heads, rows, after }: { label: string; heads: string[]; rows: { key: string; name: string; cells: string[] }[]; after?: string }) {
  return (
    <div className={s.numbers}>
      <div role="table" aria-label={label}>
        <div role="row">{heads.map((h) => <span key={h} role="columnheader">{h}</span>)}</div>
        {rows.map((r) => <div key={r.key} role="row"><span role="rowheader">{r.name}</span>{r.cells.map((c, i) => <span key={i} role="cell">{c}</span>)}</div>)}
      </div>
      {after && <p>{after}</p>}
    </div>
  );
}

const Grid = ({ ticks, y, w, locale }: { ticks: number[]; y: (v: number) => number; w: number; locale: string }) => ticks.map((v) => (
  <g key={v}>
    <line className={s.grid} x1={PAD.l} x2={w - PAD.r} y1={y(v)} y2={y(v)} />
    <text className={s.axis} x={PAD.l - 10} y={y(v) + 5} textAnchor="end">{short(v, locale)}</text>
  </g>
));

interface LinePoint {
  day: string;
  value: number;
  /** The bubble's lines. */
  tip: ReactNode;
}

/**
 * A running total by day (a project's crosses) up to the whole design (`target`, a dotted line), with the forecast ahead
 * (dashed, a ring where it will be ready) and its range as a light band; paused spans grey. A press on a point calls `onPick`.
 */
export function ProgressLine({ points, forecast, target, paused = [], onPick, label, locale }: {
  points: LinePoint[];
  forecast?: { day: string; early: string; late: string } | null;
  target?: number | null;
  paused?: [string, string][];
  onPick?: (day: string) => void;
  label: string;
  /** For the months on the time axis. */
  locale: string;
}) {
  const t = useTranslations("projectsPage");
  const { ref, w } = useWidth();
  const last = points[points.length - 1];
  const x0 = points.length ? ms(points[0]!.day) : 0;
  const xLast = last ? ms(last.day) : x0 + 86_400_000;
  // a forecast far ahead (a huge pattern: years) mustn't squash the days logged: the chart goes on a little past them,
  // and the forecast's line runs out at its edge
  const reach = Math.max(xLast - x0, 14 * 86_400_000) * 1.5;
  const x1 = Math.max(xLast, x0 + 86_400_000, forecast ? Math.min(ms(forecast.late), xLast + reach) : 0);
  const clipped = !!forecast && ms(forecast.day) > x1;
  const atEdge = forecast && last && target ? last.value + (target - last.value) * ((x1 - xLast) / (ms(forecast.day) - xLast || 1)) : 0;
  const yMax = Math.max(clipped ? atEdge : (target ?? 0), last?.value ?? 0, 1);
  const ys = ticks(yMax);
  const top = ys[ys.length - 1]! >= yMax ? ys[ys.length - 1]! : yMax;
  const X = (d: string) => PAD.l + ((ms(d) - x0) / (x1 - x0 || 1)) * (w - PAD.l - PAD.r);
  const Y = (v: number) => H - PAD.b - (v / top) * (H - PAD.t - PAD.b);
  const path = points.map((p, i) => `${i ? "L" : "M"}${X(p.day).toFixed(1)},${Y(p.value).toFixed(1)}`).join("");
  const xTicks = useMemo(() => {
    const out: string[] = [], span = Math.round((x1 - x0) / 86_400_000);
    const d = new Date(x0);
    // a short time: its days, seven at most
    if (span <= 75) {
      const step = Math.ceil((span + 1) / 7);
      for (let i = 0; i <= span; i += step) out.push(new Date(x0 + i * 86_400_000).toISOString().slice(0, 10));
      return out;
    }
    d.setUTCDate(1);
    for (let i = 0; i < 40 && d.getTime() <= x1; i++) {
      if (d.getTime() >= x0) out.push(d.toISOString().slice(0, 10));
      d.setUTCMonth(d.getUTCMonth() + Math.ceil(span / 30 / 6));
    }
    return out;
  }, [x0, x1]);
  const { at, on } = usePointed((x) => points.reduce((best, p, i) => (Math.abs(X(p.day) - x) < Math.abs(X(points[best]!.day) - x) ? i : best), 0));
  const h = at !== null ? points[at] : null;
  const n = (v: number) => formatNumber(v, locale), long = (d: string) => formatDate(d, "dayLong", locale);
  const whole = target ? t("chartWhole", { n: n(target) }) : null;
  return (
    <div ref={ref} className={s.chart}>
      <svg viewBox={`0 0 ${w} ${H}`} height={H} aria-hidden {...on} onClick={() => h && onPick?.(h.day)}>
        <Grid ticks={ys} y={Y} w={w} locale={locale} />
        {xTicks.map((d) => <text key={d} className={s.axis} x={X(d)} y={H - 6} textAnchor="middle">{x1 - x0 > 75 * 86_400_000 ? formatDate(d, "monthShort", locale, { year: x1 - x0 > 330 * 86_400_000 }) : formatDate(d, "dayShort", locale)}</text>)}
        {paused.map(([a, b]) => <rect key={a} className={s.paused} x={X(a)} y={PAD.t} width={Math.max(1, X(b) - X(a))} height={H - PAD.t - PAD.b} />)}
        {!!target && target <= top && (last?.value ?? 0) < target && (
          <>
            <line className={s.goal} x1={PAD.l} x2={w - PAD.r} y1={Y(target)} y2={Y(target)} />
            <text className={s.axis} x={PAD.l + 4} y={Y(target) - 8}>{whole}</text>
          </>
        )}
        {forecast && last && target && (clipped ? (
          <line className={s.forecast} x1={X(last.day)} y1={Y(last.value)} x2={w - PAD.r} y2={Y(atEdge)} />
        ) : (
          <>
            <polygon className={s.area} points={`${X(last.day)},${Y(last.value)} ${X(forecast.early)},${Y(target)} ${X(forecast.late)},${Y(target)}`} />
            <line className={s.forecast} x1={X(last.day)} y1={Y(last.value)} x2={X(forecast.day)} y2={Y(target)} />
            <circle className={s.ready} cx={X(forecast.day)} cy={Y(target)} r={4.5} />
          </>
        ))}
        {h && <line className={s.mark} x1={X(h.day)} x2={X(h.day)} y1={PAD.t} y2={H - PAD.b} />}
        {last && points.length > 1 && <path className={s.area} d={`${path}L${X(last.day).toFixed(1)},${Y(0)}L${X(points[0]!.day).toFixed(1)},${Y(0)}Z`} />}
        <path className={s.line} d={path} />
        {points.map((p, i) => <circle key={p.day} className={s.point} cx={X(p.day)} cy={Y(p.value)} r={at === i ? 6 : points.length > 40 ? 3 : 5} />)}
      </svg>
      {h && <Bubble left={X(h.day)} top={Y(h.value)} width={w}>{h.tip}</Bubble>}
      <Numbers label={label} heads={[t("logDay"), t("chartDaily"), t("chartTotal")]} after={[whole, forecast && t("chartReady", { day: long(forecast.day) })].filter(Boolean).join(". ")}
        rows={points.map((p, i) => ({ key: p.day, name: long(p.day), cells: [n(p.value - (points[i - 1]?.value ?? 0)), n(p.value)] }))} />
    </div>
  );
}

interface Bar {
  key: string;
  label: string;
  /** Stacked parts (by series key) — or one value. */
  parts: { series: string; value: number }[];
  tip: ReactNode;
}

/**
 * Bars over time (crosses a week, a month), stacked by series when there are several — then with a legend; the
 * series' colours follow the series, never their rank (`series`: in a fixed order, the first eight coloured, the rest
 * "other").
 */
export function Bars({ bars, series, label }: { bars: Bar[]; series?: { key: string; name: string }[]; label: string }) {
  const { locale } = useFormat();
  const t = useTranslations("projectsPage");
  const { ref, w } = useWidth();
  const max = Math.max(1, ...bars.map((b) => b.parts.reduce((n, p) => n + p.value, 0)));
  const ys = ticks(max), top = Math.max(ys[ys.length - 1]!, max);
  const inner = w - PAD.l - PAD.r, slot = inner / Math.max(1, bars.length), bw = Math.max(3, Math.min(44, slot * 0.6));
  const Y = (v: number) => H - PAD.b - (v / top) * (H - PAD.t - PAD.b);
  /** By the project, never by its rank; one alone is the accent's. */
  const colour = (key: string) => {
    const i = series?.findIndex((x) => x.key === key) ?? -1;
    return !series || series.length < 2 ? "var(--accent)" : i >= 0 && i < 8 ? `var(--series-${i + 1})` : "var(--series-other)";
  };
  const every = Math.ceil(bars.length / Math.max(1, Math.floor(inner / 54)));
  const { at, on } = usePointed((x) => Math.max(0, Math.min(bars.length - 1, Math.floor((x - PAD.l) / slot))));
  const h = at !== null ? bars[at] : null;
  const sum = (b: Bar) => b.parts.reduce((n, p) => n + p.value, 0), many = series && series.length > 1;
  return (
    <div ref={ref} className={s.chart}>
      <svg viewBox={`0 0 ${w} ${H}`} height={H} aria-hidden {...on}>
        <Grid ticks={ys} y={Y} w={w} locale={locale} />
        {bars.map((b, i) => {
          const x = PAD.l + slot * i + (slot - bw) / 2, there = b.parts.filter((p) => p.value > 0);
          let acc = 0;
          return (
            <g key={b.key} className={cx(s.bar, at !== null && at !== i && s.pale)}>
              {there.map((p, k) => {
                // 2 px between the parts; the top one has round corners
                const y0 = Y(acc) - (acc ? 2 : 0), y1 = Math.min(y0, Y(acc + p.value)), r = k === there.length - 1 ? Math.min(4, y0 - y1, bw / 2) : 0;
                acc += p.value;
                return <path key={p.series} fill={colour(p.series)} d={`M${x} ${y0}V${y1 + r}q0 ${-r} ${r} ${-r}H${x + bw - r}q${r} 0 ${r} ${r}V${y0}Z`} />;
              })}
              {i % every === 0 && <text className={s.axis} x={x + bw / 2} y={H - 6} textAnchor="middle">{b.label}</text>}
            </g>
          );
        })}
      </svg>
      {h && <Bubble left={PAD.l + slot * at! + slot / 2} top={Y(sum(h))} width={w}>{h.tip}</Bubble>}
      <Numbers label={label} heads={[t("chartWhen"), ...(many ? series.map((x) => x.name) : []), many ? t("chartTotal") : t("figCrosses")]}
        rows={bars.map((b) => ({ key: b.key, name: b.label, cells: [...(many ? series.map((x) => formatNumber(b.parts.find((p) => p.series === x.key)?.value ?? 0, locale)) : []), formatNumber(sum(b), locale)] }))} />
      {series && series.length > 1 && (
        <div className={s.legend}>
          {series.slice(0, 8).map((x, i) => <span key={x.key}><i style={{ background: `var(--series-${i + 1})` }} />{x.name}</span>)}
          {series.length > 8 && <span><i style={{ background: "var(--series-other)" }} />…</span>}
        </div>
      )}
    </div>
  );
}
