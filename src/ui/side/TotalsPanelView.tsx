"use client";

import { useTranslations } from "next-intl";
import { brandCode } from "@/core/catalog/catalog";
import { LIMITS } from "@/core/calculator/fabric";
import { shownMetres } from "@/core/calculator/skeins";
import type { ShoppingList } from "@/core/calculator/types";
import { NumberSetting } from "../common/base";
import { ColourTable } from "../common/ColourTable";
import { sideStyles } from "../common/sideStyles";
import { TimeSpent } from "../common/TimeSpent";
import { useFormat } from "../common/useFormat";
import { cx } from "../common/widgets";
import { AsyncView, Disclosure, TableSkeleton } from "../kit";
import { Section } from "./Section";
import s from "./side.module.css";
import type { TotalsPanelVM } from "./useTotalsPanel";

const OPTIONAL = ["quarter", "threeQuarter", "petite", "knots", "specials"] as const;

export function TotalsPanelView({ totals, list, stale, set, entries, setEase, setTails }: TotalsPanelVM) {
  const f = useFormat();
  const t = useTranslations();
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
          <NumberSetting label={t("totals.ease")} unit="%" value={set.ease} step={5} limits={LIMITS.ease} testId="ease" onChange={setEase} />
          <Disclosure summary={t("totals.more")}>
            <NumberSetting label={t("totals.tails")} unit="%" value={set.tails} step={5} limits={LIMITS.tails} testId="tails" onChange={setTails} />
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
