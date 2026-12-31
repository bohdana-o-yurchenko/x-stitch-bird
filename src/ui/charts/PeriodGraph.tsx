"use client";

import { useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useFormat } from "../common/useFormat";
import { cx, Icon } from "../kit";
import { Numbers } from "./Charts";
import { barLayout } from "./periodLayout";
import { seriesColour } from "./series";
import { useWidth } from "./useWidth";
import s from "./periodGraph.module.css";

/** What the page points at: a project (in its tiles) or a bar (in the graph); null: nothing. */
export type Pointed = { series: string } | { bar: string } | null;

export interface GraphBar {
  key: string;
  /** Under it: "16", "лис"; and a second line: "сб", the year. */
  label: string;
  small?: string;
  /** Its whole name, in the bubble and in the table: "16 листопада, пн". */
  name: string;
  /** By series key; the values above 0. */
  values: ReadonlyMap<string, number>;
  /** Names of what was finished in it: ✓ over it. */
  done: readonly { key: string; name: string }[];
  /** A soft band goes down behind it. */
  weekend?: boolean;
  /** Where a press on it leads. */
  href: string;
}

export interface GraphSeries {
  key: string;
  name: string;
  /** 0…7; null: grey. */
  colour: number | null;
}

/**
 * Crosses of a period (My stats): a bar a day or a month, by project — the first of `series` stands on the line in every bar —
 * with its number, ✓ where something was finished, a soft band behind weekends. A project pointed at comes down to the line, the
 * whole stays pale behind it, the numbers are its own; a bar pointed at says what was stitched, the others go pale. What is
 * pointed at is the page's (`pointed`, `onPoint`): its tiles show it too. By keyboard one stop, then ← →; on touch a tap.
 */
export function PeriodGraph({ label, bars, series, pointed, onPoint, testId }: { label: string; bars: readonly GraphBar[]; series: readonly GraphSeries[]; pointed: Pointed; onPoint: (to: Pointed) => void; testId?: string }) {
  const t = useTranslations("projectsPage");
  const f = useFormat();
  const { ref, w } = useWidth();
  const box = useRef<HTMLDivElement>(null);
  /** The bar Tab comes back to. */
  const [stop, setStop] = useState<string | null>(null);
  const touched = useRef(false);

  const project = pointed && "series" in pointed ? pointed.series : null, now = pointed && "bar" in pointed ? pointed.bar : null;
  const sums = bars.map((b) => [...b.values.values()].reduce((n, v) => n + v, 0));
  const g = barLayout(w, bars.map((b) => b.label), sums, sums.map((n) => f.number(n)), bars.some((b) => b.weekend));
  const thousands = g.ticks.at(-1)! >= 100_000;
  const full = bars.filter((_, i) => sums[i]! > 0);
  const tab = full.some((b) => b.key === stop) ? stop : full[0]?.key;

  const point = (b: GraphBar, there: boolean) => onPoint(there ? { bar: b.key } : null);
  const onKeyDown = (e: KeyboardEvent<HTMLElement>, b: GraphBar) => {
    const at = full.indexOf(b), to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: full.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = full[to];
    if (next) box.current?.querySelector<HTMLElement>(`[data-bar="${next.key}"]`)?.focus();
  };

  const i = now === null ? -1 : bars.findIndex((b) => b.key === now), at = bars[i], right = i < bars.length / 2;
  const there = at ? series.filter((x) => at.values.get(x.key)) : [];
  const x = ((i + 0.5) / bars.length) * 100;
  return (
    <div ref={ref} className={cx(s.graph, g.tight && s.tight, g.small && s.small)} data-on={project !== null ? "series" : at ? "bar" : undefined} data-testid={testId}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") onPoint(null); }}
      style={{ "--gh": `${g.height}px`, "--bw": `${g.bar}px`, "--n": bars.length } as React.CSSProperties}>
      <div ref={box} className={s.plot} role="group" aria-label={label}>
        {g.weekends(bars.map((b) => !!b.weekend)).map((b) => <span key={b.left} className={s.weekend} style={{ left: `calc(${b.left}% + 1px)`, width: `calc(${b.width}% - 2px)` }} />)}
        {g.ticks.map((v) => <span key={v} className={s.line} style={{ bottom: g.y(v) }}><span>{thousands && v ? `${f.number(v / 1000)}k` : f.number(v)}</span></span>)}
        <div className={s.bars}>
          {bars.map((b, i) => {
            const sum = sums[i]!, own = project !== null ? b.values.get(project) ?? 0 : 0, top = g.y(sum);
            const parts = series.filter((q) => b.values.get(q.key));
            const ended = b.done.length > 0 && (project === null || b.done.some((d) => d.key === project));
            let below = 0;
            const inner = (
              <>
                <i className={s.whole} style={{ height: top }} />
                {parts.map((q, k) => {
                  // 2 px between the parts; the top one has round corners
                  const from = g.y(below) + (k ? 2 : 0), value = b.values.get(q.key)!;
                  below += value;
                  const height = Math.max(2, g.y(below) - from);
                  return <i key={q.key} className={cx(k === parts.length - 1 && s.cap, q.key === project && s.own)} data-series={q.key}
                    style={{ bottom: from, height, background: seriesColour(q.colour), transform: q.key === project && k ? `translateY(${from}px)` : undefined }} />;
                })}
                {sum > 0 && <span className={s.value} style={{ bottom: top + 3, "--down": `${own ? top - g.y(own) : 0}px` } as React.CSSProperties}>{f.number(own || sum)}</span>}
                {ended && <span className={cx(s.done, !sum && s.alone)} style={{ bottom: top + (sum ? 20 : 4) }}><Icon name="done" /></span>}
                <span className={s.label}>{b.label}{b.small && <small>{b.small}</small>}</span>
              </>
            );
            const attrs = {
              className: s.bar, "data-bar": b.key, "data-full": sum > 0 || undefined, "data-now": b.key === now || undefined, "data-in": own > 0 || undefined, "data-label": g.labelled(i) || undefined,
              onPointerEnter: (e: PointerEvent) => { if (e.pointerType === "mouse") point(b, sum > 0); },
              onPointerDown: (e: PointerEvent) => { touched.current = e.pointerType !== "mouse"; if (touched.current) point(b, sum > 0 && b.key !== now); },
            };
            if (!sum) return <span key={b.key} {...attrs}>{inner}</span>;
            return (
              <Link key={b.key} href={b.href} data-testid="graph-bar" {...attrs} draggable={false} aria-label={`${b.name}: ${f.number(sum)}`} tabIndex={b.key === tab ? 0 : -1} onKeyDown={(e: KeyboardEvent<HTMLElement>) => onKeyDown(e, b)}
                onFocus={(e: FocusEvent<HTMLElement>) => { setStop(b.key); if (e.currentTarget.matches(":focus-visible")) point(b, true); }} onBlur={() => onPoint(null)}
                // a tap says what was stitched, it doesn't lead away
                onClick={(e: MouseEvent) => { if (touched.current && e.detail > 0) e.preventDefault(); }}>{inner}</Link>
            );
          })}
        </div>
        {at && there.length > 0 && (
          <div className={cx(s.bubble, right && s.right)} aria-hidden data-testid={testId && `${testId}-bubble`}
            style={{ [right ? "left" : "right"]: `calc(${right ? x : 100 - x}% + ${g.beside(i)}px)`, top: g.bubbleTop(sums[i]!, there.length) }}>
            {at.name}: <b>{f.number(sums[i]!)}</b>
            {there.map((q) => <div key={q.key}><i style={{ background: seriesColour(q.colour) }} /><span>{q.name}</span>: {f.number(at.values.get(q.key)!)}</div>)}
          </div>
        )}
      </div>
      <div className={s.foot} />
      <Numbers label={label} heads={[t("chartWhen"), ...(series.length > 1 ? series.map((q) => q.name) : []), series.length > 1 ? t("chartTotal") : t("figCrosses"), t("finished")]}
        rows={bars.map((b, i) => ({ key: b.key, name: b.name, cells: [...(series.length > 1 ? series.map((q) => f.number(b.values.get(q.key) ?? 0)) : []), f.number(sums[i]!), b.done.map((d) => d.name).join(", ") || "—"] }))} />
    </div>
  );
}
