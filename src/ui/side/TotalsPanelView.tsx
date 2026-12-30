"use client";

import { Fragment, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { brandCode } from "@/core/catalog/catalog";
import { LIMITS } from "@/core/calculator/fabric";
import { shownMetres } from "@/core/calculator/skeins";
import type { ShoppingList } from "@/core/calculator/types";
import { NumberSetting } from "../common/base";
import { TimeSpent } from "../common/TimeSpent";
import { useFormat } from "../common/useFormat";
import { cx } from "../common/widgets";
import { AsyncView, Disclosure, numClass, Placeholder, Swatch, Table, Waiting } from "../kit";
import { Group, Section } from "./Section";
import s from "./side.module.css";
import type { TotalsPanelVM } from "./useTotalsPanel";

const REST = ["half", "quarter", "threeQuarter", "petite", "backstitch", "beads", "knots", "specials"] as const;

export function TotalsPanelView({ totals, list, stale, set, entries, setEase, setTails }: TotalsPanelVM) {
  const f = useFormat();
  const t = useTranslations();
  const b = (chunks: React.ReactNode) => <b>{chunks}</b>;
  const rest = REST.filter((k) => totals[k]);
  return (
    <Section id="totals">
      <div className={s.stack} data-testid="totals">
        <Group>
          <p className={s.full}>{t.rich("totals.full", { count: f.number(totals.full), n: totals.full, b })}</p>
          {rest.length > 0 && (
            <p className={s.note}>
              {rest.map((k, i) => <Fragment key={k}>{i > 0 && ", "}{t.rich(`totals.${k}`, { count: f.number(totals[k]), n: totals[k], b })}</Fragment>)}
            </p>
          )}
          <TimeSpent compact />
        </Group>
        <Group title={t("totals.toBuyTitle")}>
          <div className={s.settings}>
            <NumberSetting className={cx(s.setting, s.field)} label={t("totals.ease")} unit="%" value={set.ease} step={5} limits={LIMITS.ease} testId="ease" onChange={setEase} />
            <Disclosure label={t("totals.more")}>
              <div className={s.folded}>
                <NumberSetting className={cx(s.setting, s.field)} label={t("totals.tails")} unit="%" value={set.tails} step={5} limits={LIMITS.tails} testId="tails" onChange={setTails} />
                <p className={s.note}>{t("totals.tailsHint")}</p>
              </div>
            </Disclosure>
          </div>
          <AsyncView data={list} waiting={<Waiting size="sm" height={(entries + 2) * 27} />}>{(list) => <BuyTables list={list} stale={stale} />}</AsyncView>
          <p className={s.note}>{t("totals.note")}</p>
        </Group>
      </div>
    </Section>
  );
}

/** The colours to buy: the sample and code, then the numbers, and a line of sums. */
function BuyTable({ head, rows, foot, testId }: { head: string[]; rows: { key: string; hex: string; label: string; name: string; round: boolean; cells: ReactNode[] }[]; foot?: ReactNode[]; testId: string }) {
  return (
    <Table density="sm" testId={testId} foot={foot} columns={head.map((label) => ({ label }))}>
      {rows.map((r) => (
        <tr key={r.key}>
          <td><span className={s.buyColour} title={`${r.label} · ${r.name}`}><Swatch size="sm" hex={r.hex} round={r.round} />{r.label}</span></td>
          {r.cells.map((c, i) => <td key={i} className={numClass}>{c}</td>)}
        </tr>
      ))}
    </Table>
  );
}

function BuyTables({ list, stale }: { list: ShoppingList; stale: boolean }) {
  const f = useFormat();
  const t = useTranslations("totals");
  const metres = (n: number) => f.number(shownMetres(n));
  const colour = (item: ShoppingList["threads"][number]["item"]) => ({ key: item.id, hex: item.hex, label: brandCode(item), name: item.name, round: item.kind === "bead" });
  if (!list.threads.length && !list.beads.length) return <Placeholder size="sm" title={t("none")} hint={t("noneHint")} testId="to-buy-none" />;
  return (
    <div className={cx(stale && s.buyStale)} data-testid="to-buy" aria-busy={stale}>
      {list.threads.length > 0 && (
        <BuyTable testId="buy-threads" head={[t("floss"), t("stitches"), t("metres"), t("skeins")]}
          rows={list.threads.map((l) => ({ ...colour(l.item), cells: [f.number(l.stitches), metres(l.metres), <b key="s">{l.skeins}</b>] }))}
          foot={[t("threadCount", { n: list.threads.length }), "", metres(list.threads.reduce((a, l) => a + l.metres, 0)), <b key="s">{list.threads.reduce((a, l) => a + l.skeins, 0)}</b>]} />
      )}
      {list.beads.length > 0 && (
        <BuyTable testId="buy-beads" head={[t("beadsHead"), t("beadCount"), t("packs")]}
          rows={list.beads.map((l) => ({ ...colour(l.item), cells: [f.number(l.beads), l.packs ? <b key="p">{l.packs}</b> : <span key="p" title={t("byWeight")}>—</span>] }))} />
      )}
    </div>
  );
}
