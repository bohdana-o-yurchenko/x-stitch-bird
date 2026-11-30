"use client";

import { Section } from "./Section";
import { useTranslations } from "next-intl";
import { brandCode } from "@/core/catalog/catalog";
import { calcSettings, LIMITS } from "@/core/calculator/fabric";
import { shownMetres } from "@/core/calculator/skeins";
import type { ShoppingList } from "@/core/calculator/types";
import { cx } from "../common/widgets";
import { useCommand, useEditorShallow } from "../hooks/editor";
import s from "./side.module.css";
import { NumberSetting } from "./NumberSetting";
import { useShopping, useUsage } from "./useUsage";
import { TimeSpent } from "../common/TimeSpent";

const OPTIONAL = ["quarter", "threeQuarter", "petite", "knots", "specials"] as const;

/**
 * Totals & shopping list (SPEC §15.67): the time spent and the stitches on the chart; then the ease (and, folded, the
 * tails) and what to buy — each thread with its stitches, metres and skeins, each bead with its packs.
 */
export function TotalsPanel() {
  const t = useTranslations();
  const run = useCommand();
  const { totals } = useUsage();
  const { list, stale } = useShopping();
  // the ease and tails as set, at once (the list follows when editing pauses)
  const set = useEditorShallow((st) => {
    const c = calcSettings(st.doc);
    return { ease: c.ease, tails: c.tails };
  });
  const b = (chunks: React.ReactNode) => <b>{chunks}</b>;
  return (
    <Section id="totals" title={t("totals.heading")} defaultOpen>
      <div data-testid="totals">
        <div className={s.group}>
          <TimeSpent compact />
          <div className={s.stats}>
            <span>{t.rich("totals.full", { count: totals.full.toLocaleString(), b })}</span>
            <span>{t.rich("totals.half", { count: totals.half.toLocaleString(), b })}</span>
            {OPTIONAL.filter((k) => totals[k]).map((k) => <span key={k}>{t.rich(`totals.${k}`, { count: totals[k].toLocaleString(), b })}</span>)}
            <span>{t.rich("totals.backstitch", { count: totals.backstitch.toLocaleString(), b })}</span>
            <span>{t.rich("totals.beads", { count: totals.beads.toLocaleString(), b })}</span>
          </div>
        </div>
        <div className={s.group}>
          <h4 className={s.groupTitle}>{t("totals.toBuyTitle")}</h4>
          <NumberSetting label={t("totals.ease")} unit="%" value={set.ease} step={5} limits={LIMITS.ease} testId="ease" onChange={(ease) => run("pattern.setAllowances", { ease })} />
          <details className={s.fold}>
            <summary>{t("totals.more")}</summary>
            <NumberSetting label={t("totals.tails")} unit="%" value={set.tails} step={5} limits={LIMITS.tails} testId="tails" onChange={(tails) => run("pattern.setAllowances", { tails })} />
            <p className={s.prowNote} style={{ margin: 0 }}>{t("totals.tailsHint")}</p>
          </details>
          {list && <BuyTables list={list} stale={stale} />}
          <p className={s.prowNote} style={{ margin: 0 }}>{t("totals.note")}</p>
        </div>
      </div>
    </Section>
  );
}

function BuyTables({ list, stale }: { list: ShoppingList; stale: boolean }) {
  const t = useTranslations("totals");
  const metres = (n: number) => shownMetres(n).toLocaleString();
  const item = (l: { item: ShoppingList["threads"][number]["item"] }) => (
    <span className={s.buyItem} title={l.item.name || undefined}>
      <span className={s.buySwatch} style={{ background: l.item.hex }} aria-hidden />
      {brandCode(l.item)}
    </span>
  );
  if (!list.threads.length && !list.beads.length) return <p className={s.prowNote} style={{ margin: 0 }}>{t("none")}</p>;
  return (
    <div className={cx(stale && s.buyStale)} data-testid="to-buy" aria-busy={stale}>
      {list.threads.length > 0 && (
        <table className={s.buyTable} data-testid="buy-threads">
          <thead>
            <tr><th>{t("floss")}</th><th>{t("stitches")}</th><th>{t("metres")}</th><th>{t("skeins")}</th></tr>
          </thead>
          <tbody>
            {list.threads.map((l) => (
              <tr key={l.item.id}>
                <td>{item(l)}</td>
                <td>{l.stitches.toLocaleString()}</td>
                <td>{metres(l.metres)}</td>
                <td><b>{l.skeins}</b></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2}>{t("threadCount", { n: list.threads.length })}</td>
              <td>{metres(list.threads.reduce((a, l) => a + l.metres, 0))}</td>
              <td><b>{list.threads.reduce((a, l) => a + l.skeins, 0)}</b></td>
            </tr>
          </tfoot>
        </table>
      )}
      {list.beads.length > 0 && (
        <table className={s.buyTable} data-testid="buy-beads">
          <thead>
            <tr><th>{t("beadsHead")}</th><th>{t("beadCount")}</th><th>{t("packs")}</th></tr>
          </thead>
          <tbody>
            {list.beads.map((l) => (
              <tr key={l.item.id}>
                <td>{item(l)}</td>
                <td>{l.beads.toLocaleString()}</td>
                <td>{l.packs ? <b>{l.packs}</b> : <span title={t("byWeight")}>—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
