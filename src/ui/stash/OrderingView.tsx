"use client";

import { useTranslations } from "next-intl";
import { Modal, cx } from "../common/widgets";
import { ColourCell } from "../common/ColourCell";
import { Button, Field, MoreMenu, motion, NumberField, Placeholder, Stepper, Tag, transitionName, useSlidingList } from "../kit";
import { OrderButton } from "../common/OrderButton";
import { StateCell } from "../common/StateCell";
import { CutSelect } from "../common/CutSelect";
import type { OrderingVM, OrderRowVM } from "./useOrdering";
import s from "./ordering.module.css";

const key = (r: OrderRowVM) => r.key;

/** `slide`: its view-transition name — its colour's when it is the colour's one row, so a row ordered moves to On its way. */
function Row({ row, slide, canEdit }: { row: OrderRowVM; slide: string; canEdit: boolean }) {
  const t = useTranslations("stash");
  const { item, stepper, size } = row;
  const { order, receive } = row.buttons;
  return (
    <li className={s.row} style={{ viewTransitionName: transitionName(slide) }} data-row data-testid="order-row" data-section={row.section} data-ref={item.id}>
      <ColourCell hex={item.hex ?? "transparent"} round={item.round} label={item.code} copy={item.label} note={[item.name, item.note].filter(Boolean).join(" · ")} title={item.note ? `${item.code} · ${item.name} · ${item.note}` : undefined} />
      <span className={s.status}>
        <StateCell kind={row.dot} title={row.line1}>{row.line1}</StateCell>
        <small title={[...row.line2, row.spare].filter(Boolean).join(" · ")}>{[...row.line2, row.spare].filter(Boolean).join(", ")}</small>
      </span>
      <span className={s.actions}>
        {canEdit && stepper && <Stepper size="sm" {...stepper} />}
        {canEdit && size && <CutSelect value={size.value} choices={size.choices} onChange={size.onChange} testId="piece-size" />}
        {canEdit && order && <OrderButton size="sm" what={item.label} onPress={order} />}
        {canEdit && receive && <OrderButton step="got" size="sm" what={item.label} onPress={receive} />}
      </span>
      {canEdit && <MoreMenu row label={t("moreFor", { colour: item.label })} of={item.label} items={row.menu} />}
    </li>
  );
}

/** To order, then On its way: a head with its count, the rows, and the totals with Copy list. */
export function OrderingView({ vm, canEdit }: { vm: OrderingVM; canEdit: boolean }) {
  const t = useTranslations("stash");
  const tc = useTranslations("common");
  const shown = useSlidingList(vm.rows, key);
  const perColour = new Map<string, number>();
  for (const r of shown) perColour.set(r.item.id, (perColour.get(r.item.id) ?? 0) + 1);
  if (!shown.length) return <Placeholder art="sleep" testId="ordering-empty" title={t("orderEmpty")} hint={t("orderEmptyHint")} />;
  const section = (id: "todo" | "way", count: number) => (
    <section aria-label={t(`sec_${id}`)} data-testid={`order-${id}`}>
      <h3 className={s.head}>
        <span>{t(`sec_${id}`)}</span>
        <Tag className={s.count}>{count}</Tag>
        <small>{t(`sec_${id}_hint`)}</small>
      </h3>
      <ul className={s.rows}>
        {shown.filter((r) => r.section === id).map((r) => <Row key={r.key} row={r} slide={`order-${perColour.get(r.item.id)! > 1 ? r.key : r.item.id}`} canEdit={canEdit} />)}
      </ul>
    </section>
  );
  return (
    <div className={cx(s.ordering, motion.fadeIn)} data-testid="ordering">
      {section("todo", vm.todo)}
      {section("way", vm.way)}
      <div className={s.foot}>
        <b>{vm.footTodo}</b>
        <span>{vm.footWay}</span>
        <Button size="sm" onClick={vm.copy} disabled={!vm.todo} testId="copy-list">{t("copyList")}</Button>
      </div>
      {vm.change && (
        <Modal narrow icon="truck" title={vm.change.title} onClose={vm.change.close} buttons={[{ label: tc("cancel") }, { label: tc("save"), primary: true, disabled: !vm.change.ok, onClick: vm.change.save }]}>
          <Field label={vm.change.unit}>
            <NumberField autoFocus value={vm.change.value} onChange={vm.change.onValue} testId="change-amount" />
          </Field>
        </Modal>
      )}
    </div>
  );
}
