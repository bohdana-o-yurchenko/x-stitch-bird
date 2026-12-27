"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ColourCell } from "../common/ColourCell";
import { StateCell } from "../common/StateCell";
import { cx } from "../common/widgets";
import { MoreMenu, SourceChip, Stepper, Table } from "../kit";
import { BuyButtons } from "../common/BuyButtons";
import { OrderButton } from "../common/OrderButton";
import s from "./materials.module.css";
import type { ColourTableVM, MaterialRow } from "./useColourTable";

function Row({ r, kind }: { r: MaterialRow; kind: "floss" | "beads" }) {
  const t = useTranslations("projectsPage");
  const actions = r.stepper || r.bought || r.order || r.receive;
  return (
    <tr className={cx(r.flash && s.flash)} data-testid={`row-${kind}`}>
      <td>
        <ColourCell hex={r.hex} label={r.label} copy={r.label} name={r.name} round={r.round} note={r.insteadOf && (
          <span data-testid="sub-chip">
            {t("insteadOf")} <s>{r.insteadOf.code}</s>
            {r.insteadOf.undo && <> · <button type="button" className={s.link} onClick={r.insteadOf.undo}>{t("undoSwap")}</button></>}
          </span>
        )} />
      </td>
      <td>
        <b className={s.amount}>{r.needs.main}</b>
        <small className={s.under}>{r.needs.sub}</small>
      </td>
      <td>
        <SourceChip label={r.from.label} items={r.from.items} title={t("from")} testId="from" />
        {r.from.sub && <small className={s.under}>{r.from.sub}</small>}
      </td>
      <td>
        <div className={s.state} data-testid="state">
          <div>
            {r.lines.map((l) => <StateCell key={l.key} kind={l.dot} title={l.title}>{l.text}</StateCell>)}
            {(r.note || r.orders) && (
              <small className={cx(s.under, s.note)}>
                {r.note ? (
                  <span title={r.note.title} data-testid="taken-by">
                    {r.note.words} <Link href={r.note.href}>«{r.note.name}»</Link>{r.note.place ? ` (№${r.note.place})` : ""}{r.note.more > 0 ? ` +${r.note.more}` : ""}
                  </span>
                ) : r.orders}
              </small>
            )}
          </div>
          {actions && (
            <div className={s.stateActions}>
              {r.stepper && <Stepper size="sm" {...r.stepper} />}
              {r.bought && r.order && <BuyButtons size="sm" what={r.label} onBought={r.bought} onOrdered={r.order} />}
              {r.receive && <OrderButton step="got" size="sm" what={r.label} onPress={r.receive} />}
            </div>
          )}
        </div>
        <MoreMenu row label={t("moreFor", { name: r.label })} of={r.label} items={r.menu} />
      </td>
    </tr>
  );
}

/** A project's floss or beads: the rows to see to, then the ready ones folded into one line. */
export function ColourTableView({ kind, vm, buying }: { kind: "floss" | "beads"; vm: ColourTableVM; /** Only what's to buy. */ buying: boolean }) {
  const t = useTranslations("projectsPage");
  return (
    <Table edge="card" actions className={s.table} testId={`project-${kind}`} columns={[{ label: t("colour") }, { label: t(buying ? "toBuyCol" : "needs") }, { label: t("from") }, { label: t("stateCol") }]}
      foot={vm.total ? [<b key="t">{t("together")}</b>, <b key="n" data-testid="together">{vm.total}</b>, "", ""] : undefined}>
      {vm.rows.map((r) => <Row key={r.key} r={r} kind={kind} />)}
      {vm.folded.length > 0 && (
        <tr className={s.fold}>
          <td colSpan={4}>
            <button type="button" aria-expanded={vm.open} onClick={vm.toggle} data-testid={`ready-${kind}`}>
              <span aria-hidden>{vm.open ? "▾" : "▸"}</span>
              <b>{t("readyColours", { n: vm.folded.length })}</b>
              <small>{t("readyColoursHint")}</small>
            </button>
          </td>
        </tr>
      )}
      {vm.open && vm.folded.map((r) => <Row key={r.key} r={r} kind={kind} />)}
    </Table>
  );
}
