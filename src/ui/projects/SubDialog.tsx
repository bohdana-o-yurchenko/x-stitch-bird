"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { BEAD_CATALOGUES, libraryColor, THREAD_CATALOGUES } from "@/core/catalog/catalog";
import { closeness, inOtherBrands, seriesOf, similar, SIMILAR } from "@/core/catalog/colourInfo";
import { makeColor, type ColorEntry } from "@/core/color/colorEntry";
import { deltaE2000 } from "@/core/color/colorMath";
import type { CustomColor } from "@/core/pattern/types";
import type { Plan } from "@/core/projects/plan";
import type { BeadNeed, ThreadNeed } from "@/core/projects/projects";
import { BUILT_IN_THREAD_BRANDS } from "@/core/pattern/brands";
import { stashOf } from "@/editor/stash";
import { Modal, cx, ui } from "../common/widgets";
import home from "../home/home.module.css";
import { useStash } from "../stash/useStash";
import { useStashShort } from "../stash/StashSection";
import { countBy, MaterialsNav } from "../threads/MaterialsNav";
import { filterItems, type Item } from "../threads/inventoryView";
import { ThreadList } from "../threads/ThreadList";
import threads from "../threads/threads.module.css";
import s from "./projects.module.css";

type Kind = "thread" | "bead";

/** Best matches shown above the list, at most. */
const BEST = 8;

/**
 * Another colour for one of the pattern's (SPEC §15.78): floss or beads (a bead can be stitched as a cross, a cross as
 * a bead) — the colour picker below, with the best matches on top and the list nearest to the pattern's colour first.
 */
export function SubDialog({ kind: table, need, all, own, onPick, onClose }: {
  /** The table the colour is in: what it's stitched as now. */
  kind: "floss" | "beads";
  need: ThreadNeed | BeadNeed;
  all: Plan;
  own: readonly CustomColor[];
  onPick: (ref: string) => void;
  onClose: () => void;
}) {
  const t = useTranslations("projectsPage");
  // what the pattern has (a bead or floss), whatever it's stitched as now
  const own0 = own.find((c) => c.id === need.ref);
  const original: Kind = libraryColor(need.ref)?.kind === "bead" || own0?.kind === "bead" || (!libraryColor(need.ref) && !own0 && table === "beads") ? "bead" : "thread";
  return (
    <ColourPickDialog title={t("subTitle", { colour: `${need.brand} ${need.code}` })} kind={original} switchable target={need} held={all.held} own={own}
      hint={(k) => <>{t("subHint")}{k !== original && <> <b>{t(k === "thread" ? "subAsCross" : "subAsBead")}</b></>}</>}
      pickLabel={(e) => t("subPickNamed", { colour: e ? `${e.brand} ${e.code}` : "" })}
      onPick={(e) => onPick(e.id)} onClose={onClose} />
  );
}

/**
 * A colour picked from everything there is, as a small Floss / Beads page (SPEC §15.78): floss or beads
 * (`switchable`), the brands and their series, *In my stash*, a search; the stash's amounts in the list. With a
 * `target` (the pattern's colour): the list nearest to it first, and — while nothing is searched or chosen — its best
 * matches on top (equivalents by the makers' charts, close colours, the stash's first), each taken with one click.
 */
export function ColourPickDialog({ title, kind: first, switchable, target: of, held, own, hint, pickLabel, onPick, onClose }: {
  title: string;
  kind: Kind;
  switchable?: boolean;
  target?: ThreadNeed | BeadNeed;
  /** What the projects hold of each colour (free = what's not set aside). */
  held?: Plan["held"];
  own: readonly CustomColor[];
  hint?: (kind: Kind) => ReactNode;
  pickLabel: (e: ColorEntry | null) => string;
  onPick: (e: ColorEntry) => void;
  onClose: () => void;
}) {
  const t = useTranslations("projectsPage");
  const tt = useTranslations("threadsPage");
  const ts = useTranslations("stash");
  const { items: stash } = useStash();
  const short = useStashShort();
  const [kind, setKind] = useState<Kind>(first);
  const [brand, setBrand] = useState<string | null>(null);
  const [series, setSeries] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [inStash, setInStash] = useState(false);
  const [picked, setPicked] = useState<ColorEntry | null>(null);

  const target = useMemo(() => (of ? makeColor({ id: of.ref, kind: first, brand: of.brand, code: of.code, name: of.name, hex: of.hex, order: 0 }) : null), [of, first]);
  const catalogues = kind === "thread" ? THREAD_CATALOGUES : BEAD_CATALOGUES;
  const builtIn = kind === "thread" ? BUILT_IN_THREAD_BRANDS : Object.keys(BEAD_CATALOGUES);
  const stashRefs = useMemo(() => new Set([...(stash?.values() ?? [])].filter((i) => i.what === kind).map((i) => i.ref)), [stash, kind]);
  const free = (ref: string) => {
    const h = held?.get(ref);
    return h ? Math.max(0, h.have - h.booked) : 0;
  };

  // the catalogue and one's own — nearest to the pattern's colour first, when there's one
  const items = useMemo<(Item & { d: number })[]>(() => {
    const all = [
    ...Object.values(catalogues).flat().map((entry) => ({ entry, own: null })),
    ...own.filter((c) => c.kind === kind).map((c, i) => ({ entry: makeColor({ id: c.id, kind: c.kind, brand: c.brand, code: c.code, name: c.name, hex: c.hex, order: 1e6 + i, ...(c.series ? { series: c.series } : {}) }), own: c })),
    ].filter((i) => i.entry.id !== of?.ref);
    return target ? all.map((i) => ({ ...i, d: deltaE2000(target.lab, i.entry.lab) })).sort((a, b) => a.d - b.d) : all.map((i) => ({ ...i, d: 0 }));
  }, [catalogues, own, kind, of?.ref, target]);
  const keep = (i: Item) => !inStash || stashRefs.has(i.entry.id);
  const brands = useMemo(() => {
    const counts = new Map<string, number>(builtIn.map((b) => [b, 0]));
    for (const i of items) if (keep(i)) counts.set(i.entry.brand, (counts.get(i.entry.brand) ?? 0) + 1);
    return [...counts].sort(([a], [b]) => (builtIn.includes(a) ? builtIn.indexOf(a) : 99) - (builtIn.includes(b) ? builtIn.indexOf(b) : 99) || a.localeCompare(b));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, inStash, stashRefs, builtIn]);
  const seriesOfBrand = (b: string) => {
    const list = countBy(items, (i) => (i.entry.brand === b && keep(i) ? seriesOf(i.entry) : null));
    return list.length > 1 ? list : [];
  };
  const branches = kind === "bead" && brand ? seriesOfBrand(brand) : [];
  const inSeries = branches.some(([x]) => x === series) ? series : null;
  const shown = filterItems(items.filter(keep), { brand, onlyMine: false, family: null, series: inSeries, query });

  // the best: the makers' equivalents and close ones of a catalogue colour, then what's near in the stash
  const best = useMemo(() => {
    if (!of) return [];
    const e = libraryColor(of.ref);
    const chart = e && e.kind === kind ? inOtherBrands(e, catalogues).filter((m) => m.how === "chart" || m.d < SIMILAR).map((m) => ({ entry: m.entry, how: m.how === "chart" ? "chart" : closeness(m.d) as string })) : [];
    const near = e && e.kind === kind ? similar(e, catalogues[e.brand] ?? [], 6).close.map((x) => ({ entry: x.entry, how: closeness(x.d) as string })) : [];
    const seen = new Set([...chart, ...near].map((x) => x.entry.id));
    const fromStash = items.filter((i) => stashRefs.has(i.entry.id) && !seen.has(i.entry.id) && i.d < 2 * SIMILAR).map((i) => ({ entry: i.entry, how: closeness(i.d) as string }));
    return [...chart, ...near, ...fromStash].filter((x) => x.entry.id !== of.ref)
      .map((x) => ({ ...x, has: short(stashOf(stash, x.entry.id)), free: free(x.entry.id) }))
      .sort((a, b) => Number(!!b.has) - Number(!!a.has) || b.free - a.free)
      .slice(0, BEST);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [of, kind, catalogues, items, stashRefs, stash]);
  const browsing = !!query.trim() || !!brand || inStash;

  const switchKind = (k: Kind) => {
    setKind(k);
    setBrand(null);
    setSeries(null);
    setPicked(null);
  };
  const pick = (e: ColorEntry) => {
    onPick(e);
    onClose();
  };
  const label = (e: ColorEntry) => `${e.brand} ${e.code}`;

  return (
    <Modal title={title} full onClose={onClose}
      buttons={[{ label: t("cancel") }, { label: picked ? pickLabel(picked) : t("subPick"), primary: true, disabled: !picked, onClick: () => picked && onPick(picked) }]}>
      <div className={s.subHead}>
        {switchable && <div className={ui.seg} role="radiogroup" aria-label={title}>
          {(["thread", "bead"] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} className={cx(kind === k && ui.on)} onClick={() => switchKind(k)} data-testid={`sub-kind-${k}`}>{t(k === "thread" ? "floss" : "beads")}</button>
          ))}
        </div>}
        <input className={cx(home.search, threads.search)} type="search" placeholder={tt(kind === "thread" ? "search" : "searchBeads")} aria-label={tt("searchLabel")} value={query}
          onChange={(e) => setQuery(e.target.value)} onFocus={(e) => e.currentTarget.select()} onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), setQuery(""))} data-testid="sub-search" />
      </div>
      {hint && <p className={ui.hint}>{hint(kind)}</p>}

      {!browsing && best.length > 0 && (
        <section className={s.subBest}>
          <h4>{t("subBest")}</h4>
          <ul className={s.subList} data-testid="sub-list">
            {best.map((x) => (
              <li key={x.entry.id}>
                <span className={s.colour}>
                  <span className={cx(s.dot, kind === "bead" && s.round)} style={{ backgroundColor: x.entry.hex }} />
                  <b>{label(x.entry)}</b>
                  <small className={s.name}>{x.entry.name}</small>
                </span>
                <small className={ui.hint}>{x.how === "chart" ? tt("how_chart") : tt(`close_${x.how}`)}</small>
                <span className={cx(s.word, !x.has && s.wordWould)}>{x.has ?? t("notInStash")}</span>
                <button type="button" className={cx(ui.btn, ui.sm, x.has && ui.primary)} onClick={() => pick(x.entry)} data-testid="sub-pick">{t("subPick")}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={cx(threads.layout, s.subBrowse)}>
        <MaterialsNav testId="sub-brands"
          quick={[{ id: "sub-in-stash", label: ts("filter_in"), on: inStash, set: setInStash, count: stash ? stashRefs.size : "…" }]}
          brands={brands} brand={brand} onBrand={(b) => {
            setBrand(b);
            setSeries(null);
          }}
          seriesOf={kind === "bead" ? (b) => (b === brand ? branches : seriesOfBrand(b)) : undefined}
          series={inSeries} onSeries={setSeries} filtering={inStash} />
        <section className={threads.listSide} data-testid="sub-all">
          {shown.length ? (
            <ThreadList items={shown} view="compact" picked={picked?.id ?? null} onPick={(i) => setPicked(i.entry)} onOpen={(i) => pick(i.entry)}
              stash={stash ? (i) => short(stashOf(stash, i.entry.id)) : undefined} />
          ) : <p className={ui.hint}>{tt("noMatch")}</p>}
        </section>
      </div>
      {!picked && <p className={ui.hint}>{t("subChoose")}</p>}
    </Modal>
  );
}
