"use client";

import { Section } from "./Section";
import { ColourTable } from "../common/ColourTable";
import { useTranslations } from "next-intl";
import { brandCode } from "@/core/catalog/catalog";
import { calcSettings, LIMITS } from "@/core/calculator/fabric";
import { shownMetres } from "@/core/calculator/skeins";
import type { ShoppingList } from "@/core/calculator/types";
import { cx } from "../common/widgets";
import { useCommand, useEditorShallow, useEditorState } from "../hooks/editor";
import s from "./side.module.css";
import { NumberSetting } from "../common/base";
import { useShopping, useUsage } from "./useUsage";
import { TimeSpent } from "../common/TimeSpent";
import { AsyncView, Disclosure, TableSkeleton } from "../kit";
import { useFormat } from "../common/useFormat";
import { sideStyles } from "../common/sideStyles";

const OPTIONAL = ["quarter", "threeQuarter", "petite", "knots", "specials"] as const;

/**
 * Totals & shopping list (SPEC §15.67): the time spent and the stitches on the chart; then the ease (and, folded, the
 * tails) and what to buy — each thread with its stitches, metres and skeins, each bead with its packs.
 */
export function TotalsPanel() {
  const f = useFormat();
  const t = useTranslations();
  const run = useCommand();
  const { totals } = useUsage();
  const { list, stale } = useShopping();
  // the ease and tails as set, at once (the list follows when editing pauses)
  const set = useEditorShallow((st) => {
    const c = calcSettings(st.doc);
    return { ease: c.ease, tails: c.tails };
  });
  // what to buy comes when the worker has counted: its rows' place is kept until then (B65)
  const entries = useEditorState((st) => st.doc.key.filter(Boolean).length);
  const b = (chunks: React.ReactNode) => <b>{chunks}</b>;
  return (
    <Section id="totals" title={t("totals.heading")} defaultOpen>
      <div data-testid="totals">
        <div className={sideStyles.group}>
          <TimeSpent compact />
          <div className={s.stats}>
            <span>{t.rich("totals.full", { count: f.number(totals.full), b })}</span>
            <span>{t.rich("totals.half", { count: f.number(totals.half), b })}</span>
            {OPTIONAL.filter((k) => totals[k]).map((k) => <span key={k}>{t.rich(`totals.${k}`, { count: f.number(totals[k]), b })}</span>)}
            <span>{t.rich("totals.backstitch", { count: f.number(totals.backstitch), b })}</span>
            <span>{t.rich("totals.beads", { count: f.number(totals.beads), b })}</span>
          </div>
        </div>
        <div className={sideStyles.group}>
          <h4 className={sideStyles.groupTitle}>{t("totals.toBuyTitle")}</h4>
          <NumberSetting label={t("totals.ease")} unit="%" value={set.ease} step={5} limits={LIMITS.ease} testId="ease" onChange={(ease) => run("pattern.setAllowances", { ease })} />
          <Disclosure summary={t("totals.more")}>
            <NumberSetting label={t("totals.tails")} unit="%" value={set.tails} step={5} limits={LIMITS.tails} testId="tails" onChange={(tails) => run("pattern.setAllowances", { tails })} />
            <p className={s.prowNote} style={{ margin: 0 }}>{t("totals.tailsHint")}</p>
          </Disclosure>
          <AsyncView data={list} skeleton={<TableSkeleton rows={entries + 2} cols={4} rowHeight={27} />}>{(list) => <BuyTables list={list} stale={stale} />}</AsyncView>
          <p className={s.prowNote} style={{ margin: 0 }}>{t("totals.note")}</p>
        </div>
      </div>
    </Section>
  );
}

function BuyTables({ list, stale }: { list: ShoppingList; stale: boolean }) {
  const f = useFormat();
  const t = useTranslations("totals");
  const metres = (n: number) => f.number(shownMetres(n));
  const colour = (item: ShoppingList["threads"][number]["item"]) => ({ key: item.id, hex: item.hex, label: brandCode(item), title: item.name, round: item.kind === "bead" });
  if (!list.threads.length && !list.beads.length) return <p className={s.prowNote} style={{ margin: 0 }}>{t("none")}</p>;
  return (
    <div className={cx(stale && s.buyStale)} data-testid="to-buy" aria-busy={stale}>
      {list.threads.length > 0 && (
        <ColourTable testId="buy-threads" head={[t("floss"), t("stitches"), t("metres"), t("skeins")]}
          rows={list.threads.map((l) => ({ ...colour(l.item), cells: [f.number(l.stitches), metres(l.metres), <b key="s">{l.skeins}</b>] }))}
          foot={[t("threadCount", { n: list.threads.length }), "", metres(list.threads.reduce((a, l) => a + l.metres, 0)), <b key="s">{list.threads.reduce((a, l) => a + l.skeins, 0)}</b>]} />
      )}
      {list.beads.length > 0 && (
        <ColourTable testId="buy-beads" head={[t("beadsHead"), t("beadCount"), t("packs")]}
          rows={list.beads.map((l) => ({ ...colour(l.item), cells: [f.number(l.beads), l.packs ? <b key="p">{l.packs}</b> : <span key="p" title={t("byWeight")}>—</span>] }))} />
      )}
    </div>
  );
}
