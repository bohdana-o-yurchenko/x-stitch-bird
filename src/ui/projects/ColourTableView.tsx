"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ColourCell } from "../common/ColourCell";
import { StateCell } from "../common/StateCell";
import { cx } from "../common/widgets";
import { Button, RowMenu, SourceChip, Table } from "../kit";
import { StepperView } from "../stash/ShopControlsView";
import s from "./materials.module.css";
import type { ColourTableVM, MaterialRow } from "./useColourTable";

function Row({ r, kind }: { r: MaterialRow; kind: "floss" | "beads" }) {
  const t = useTranslations("projectsPage");
  const actions = r.stepper || r.bought || r.order || r.receive;
  return (
    <tr className={cx(r.flash && s.flash)} data-testid={`row-${kind}`}>
      <td>
        <ColourCell hex={r.hex} label={r.label} name={r.name} round={r.round} large stacked note={r.insteadOf && (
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
        <SourceChip tone={r.from.tone} label={r.from.label} items={r.from.items} title={t("from")} testId="from" />
        {r.from.sub && <small className={s.under}>{r.from.sub}</small>}
      </td>
      <td>
        <StateCell
          testId="state"
          lines={r.lines}
          sub={r.note ? (
            <span className={s.note} title={r.note.title} data-testid="taken-by">
              {r.note.words} <Link href={r.note.href}>«{r.note.name}»</Link>{r.note.place ? ` (№${r.note.place})` : ""}{r.note.more > 0 ? ` +${r.note.more}` : ""}
            </span>
          ) : r.orders}
          actions={actions ? (
            <>
              {r.stepper && <StepperView n={r.stepper.n} unit={r.stepper.unit} step={r.stepper.step} label={r.stepper.label} disabled={false} onChange={r.stepper.onChange} bare boxed />}
              {r.bought && <Button size="sm" busy={r.bought.busy} onClick={r.bought.press} title={t("boughtTitle")} testId="bought">{r.bought.done && "✓ "}{t("bought")}</Button>}
              {r.order && <Button size="sm" variant="primary" busy={r.order.busy} onClick={r.order.press} title={t("orderedTitle")} testId="order">{r.order.done && "✓ "}{t("orderIt")}</Button>}
              {r.receive && <Button size="sm" variant="soft" busy={r.receive.busy} onClick={r.receive.press} testId="received">{t("received")}</Button>}
            </>
          ) : undefined}
        />
        <RowMenu title={t("moreFor", { name: r.label })} items={r.menu} />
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
