"use client";

import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { cx } from "../common/widgets";
import { useFormat } from "../common/useFormat";
import s from "./charts.module.css";
import { formatDate, formatNumber } from "../kit";

/** Where a hint at `left` sits so the chart doesn't cut it: its side near an edge (the hint is about 140 px wide). */
const tipSide = (left: number, width: number): "start" | "mid" | "end" => (left < 80 ? "start" : left > width - 80 ? "end" : "mid");

/*
 * Small SVG charts drawn by the app (SPEC §15.74), no library: thin marks, a recessive grid, a hover tooltip on every
 * chart. Days are "YYYY-MM-DD"; the x scale is calendar time.
 */

const H = 220, PAD = { l: 52, r: 12, t: 12, b: 26 };
const ms = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** Round, readable ticks for 0…max. */
function ticks(max: number, n = 4): number[] {
  if (max <= 0) return [0];
  const raw = max / n, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= raw)!;
  return Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
}
const short = (n: number, locale: string) => (n >= 10_000 ? `${formatNumber(Math.round(n / 1000), locale)}k` : n >= 1000 ? `${formatNumber(n / 1000, locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}k` : formatNumber(Math.round(n), locale));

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

export interface LinePoint {
  day: string;
  value: number;
  /** The tooltip's lines. */
  tip: ReactNode;
}

/**
 * A running total by day (a project's crosses), with the forecast ahead (dashed, to `target`) and its range as a
 * light band; paused spans grey. A click on a point calls `onPick`.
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
  const { ref, w } = useWidth();
  const [hover, setHover] = useState<number | null>(null);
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
    const out: string[] = [], span = (x1 - x0) / 86_400_000, months = span > 75;
    const d = new Date(x0);
    d.setUTCDate(1);
    for (let i = 0; i < 40 && d.getTime() <= x1; i++) {
      if (d.getTime() >= x0) out.push(d.toISOString().slice(0, 10));
      d.setUTCMonth(d.getUTCMonth() + (months ? Math.ceil(span / 30 / 6) : 1));
    }
    return out;
  }, [x0, x1]);
  const h = hover !== null ? points[hover] : null;
  return (
    <div ref={ref} className={s.chart} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${w} ${H}`} height={H} role="img" aria-label={label}>
        {ys.map((v) => (
          <g key={v}>
            <line className={s.grid} x1={PAD.l} x2={w - PAD.r} y1={Y(v)} y2={Y(v)} />
            <text className={s.axis} x={PAD.l - 8} y={Y(v) + 4} textAnchor="end">{short(v, locale)}</text>
          </g>
        ))}
        {xTicks.map((d) => <text key={d} className={s.axis} x={X(d)} y={H - 6} textAnchor="middle">{formatDate(d, "monthShort", locale, { year: x1 - x0 > 330 * 86_400_000 })}</text>)}
        {paused.map(([a, b]) => <rect key={a} className={s.paused} x={X(a)} y={PAD.t} width={Math.max(1, X(b) - X(a))} height={H - PAD.t - PAD.b} />)}
        {forecast && last && target && (clipped ? (
          <line className={s.forecast} x1={X(last.day)} y1={Y(last.value)} x2={w - PAD.r} y2={Y(atEdge)} />
        ) : (
          <>
            <polygon className={s.band} points={`${X(last.day)},${Y(last.value)} ${X(forecast.early)},${Y(target)} ${X(forecast.late)},${Y(target)}`} />
            <line className={s.forecast} x1={X(last.day)} y1={Y(last.value)} x2={X(forecast.day)} y2={Y(target)} />
          </>
        ))}
        <path className={s.line} d={path} />
        {h && <line className={s.cross} x1={X(h.day)} x2={X(h.day)} y1={PAD.t} y2={H - PAD.b} />}
        {points.map((p, i) => <circle key={p.day} className={cx(s.point, hover === i && s.on)} cx={X(p.day)} cy={Y(p.value)} r={hover === i ? 6 : 4} />)}
        {points.map((p, i) => (
          <rect key={`hit-${p.day}`} className={s.hit} x={X(p.day) - 10} y={PAD.t} width={20} height={H - PAD.t - PAD.b}
            onMouseEnter={() => setHover(i)} onClick={() => onPick?.(p.day)} />
        ))}
      </svg>
      {h && <div className={cx(s.tip, tipSide(X(h.day), w) === "start" && s.tipStart, tipSide(X(h.day), w) === "end" && s.tipEnd, Y(h.value) < 40 && s.tipBelow)} style={{ left: X(h.day), top: Y(h.value) }}>{h.tip}</div>}
    </div>
  );
}

export interface Bar {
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
  const { ref, w } = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...bars.map((b) => b.parts.reduce((n, p) => n + p.value, 0)));
  const ys = ticks(max), top = Math.max(ys[ys.length - 1]!, max);
  const inner = w - PAD.l - PAD.r, slot = inner / Math.max(1, bars.length), bw = Math.max(3, Math.min(28, slot - 4));
  const Y = (v: number) => H - PAD.b - (v / top) * (H - PAD.t - PAD.b);
  const colour = (key: string) => {
    const i = series?.findIndex((x) => x.key === key) ?? -1;
    return i >= 0 && i < 8 ? `var(--series-${i + 1})` : series ? "var(--series-other)" : "var(--accent)";
  };
  const every = Math.ceil(bars.length / Math.max(1, Math.floor(inner / 54)));
  const h = hover !== null ? bars[hover] : null;
  return (
    <div ref={ref} className={s.chart} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${w} ${H}`} height={H} role="img" aria-label={label}>
        {ys.map((v) => (
          <g key={v}>
            <line className={s.grid} x1={PAD.l} x2={w - PAD.r} y1={Y(v)} y2={Y(v)} />
            <text className={s.axis} x={PAD.l - 8} y={Y(v) + 4} textAnchor="end">{short(v, locale)}</text>
          </g>
        ))}
        {bars.map((b, i) => {
          const cx0 = PAD.l + slot * i + (slot - bw) / 2;
          let acc = 0;
          return (
            <g key={b.key}>
              {b.parts.filter((p) => p.value > 0).map((p) => {
                const y = Y(acc + p.value), hgt = Y(acc) - y;
                acc += p.value;
                // a 2px gap between stacked parts
                return <rect key={p.series} x={cx0} y={y} width={bw} height={Math.max(0, hgt - 2)} rx={2} fill={colour(p.series)} />;
              })}
              {i % every === 0 && <text className={s.axis} x={cx0 + bw / 2} y={H - 6} textAnchor="middle">{b.label}</text>}
              <rect className={s.hit} x={PAD.l + slot * i} y={PAD.t} width={slot} height={H - PAD.t - PAD.b} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />
            </g>
          );
        })}
      </svg>
      {h && (() => {
        const left = PAD.l + slot * hover! + slot / 2, top = Y(h.parts.reduce((n, p) => n + p.value, 0));
        // kept inside the chart: its sides, and below a tall bar (a tap shows it on a phone too)
        return <div className={cx(s.tip, tipSide(left, w) === "start" && s.tipStart, tipSide(left, w) === "end" && s.tipEnd, top < 40 && s.tipBelow)} style={{ left, top }}>{h.tip}</div>;
      })()}
      {series && series.length > 1 && (
        <div className={s.legend}>
          {series.slice(0, 8).map((x, i) => <span key={x.key}><i style={{ background: `var(--series-${i + 1})` }} />{x.name}</span>)}
          {series.length > 8 && <span><i style={{ background: "var(--series-other)" }} />…</span>}
        </div>
      )}
    </div>
  );
}
