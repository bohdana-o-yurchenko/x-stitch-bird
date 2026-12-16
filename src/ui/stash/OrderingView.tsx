"use client";

import { useTranslations } from "next-intl";
import { Modal, cx } from "../common/widgets";
import { ColourCell } from "../common/ColourCell";
import { EmptyState } from "../common/EmptyState";
import { Button, fieldClass, motion, NumberField, RowMenu, Select, StatusDot, Tag, useLeavingList } from "../kit";
import { StepperView } from "./ShopControlsView";
import type { OrderingVM, OrderRowVM } from "./useOrdering";
import s from "./ordering.module.css";

const key = (r: OrderRowVM) => r.key;

function Row({ row, leaving, canEdit }: { row: OrderRowVM; leaving: boolean; canEdit: boolean }) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const { item, stepper, size } = row;
  const { order, receive } = row.buttons;
  return (
    <li className={cx(s.row, leaving ? motion.fadeOut : motion.fadeIn)} data-row data-testid="order-row" data-section={row.section} data-ref={item.id} inert={leaving || undefined}>
      <ColourCell hex={item.hex ?? "transparent"} round={item.round} label={item.code} note={[item.name, item.note].filter(Boolean).join(" · ")} title={item.note ? `${item.code} · ${item.name} · ${item.note}` : undefined} large />
      <span className={s.status}>
        <StatusDot kind={row.dot} />
        <span className={s.words}>
          <b title={row.line1}>{row.line1}</b>
          <small title={[...row.line2, row.spare].filter(Boolean).join(" · ")}>
            {row.line2.join(" · ")}
            {row.spare && <span className={s.spare}>{row.line2.length ? " · " : ""}{row.spare}</span>}
          </small>
        </span>
      </span>
      <span className={s.actions}>
        {canEdit && stepper && <StepperView n={stepper.n} unit={stepper.unit} step={stepper.step} label={stepper.label} disabled={false} onChange={stepper.onChange} bare boxed />}
        {canEdit && size && (
          <Select label={t("pieceToBuy")} value={size.value} onChange={size.onChange} testId="piece-size">
            {size.choices.map((c) => <option key={c} value={c}>{c.replace("x", " × ")} {t("cm")}</option>)}
          </Select>
        )}
        {canEdit && order && <Button variant="primary" size="sm" className={s.order} busy={order.busy} onClick={order.press} testId="order">{order.done && "✓ "}{tp("orderIt")}</Button>}
        {canEdit && receive && <Button variant="soft" size="sm" className={s.order} busy={receive.busy} onClick={receive.press} testId="received">{tp("received")}</Button>}
      </span>
      {canEdit && <RowMenu title={t("moreFor", { colour: item.label })} items={row.menu} />}
    </li>
  );
}

/** To order, then On its way: a head with its count, the rows, and the totals with Copy list. */
export function OrderingView({ vm, canEdit }: { vm: OrderingVM; canEdit: boolean }) {
  const t = useTranslations("stash");
  const tc = useTranslations("common");
  const shown = useLeavingList(vm.rows, key);
  if (!shown.length) return <EmptyState testId="ordering-empty" title={t("orderEmpty")} hint={t("orderEmptyHint")} />;
  const section = (id: "todo" | "way", count: number) => (
    <section aria-label={t(`sec_${id}`)} data-testid={`order-${id}`}>
      <h3 className={s.head}>
        <span>{t(`sec_${id}`)}</span>
        <Tag className={s.count}>{count}</Tag>
        <small>{t(`sec_${id}_hint`)}</small>
      </h3>
      <ul className={s.rows}>
        {shown.filter((x) => x.item.section === id).map((x) => <Row key={x.item.key} row={x.item} leaving={x.leaving} canEdit={canEdit} />)}
      </ul>
    </section>
  );
  return (
    <div className={s.ordering} data-testid="ordering">
      {section("todo", vm.todo)}
      {section("way", vm.way)}
      <div className={s.foot}>
        <b>{vm.footTodo}</b>
        <span>{vm.footWay}</span>
        <Button size="sm" onClick={vm.copy} disabled={!vm.todo} testId="copy-list">{t("copyList")}</Button>
      </div>
      {vm.change && (
        <Modal narrow title={vm.change.title} onClose={vm.change.close} buttons={[{ label: tc("cancel") }, { label: tc("save"), primary: true, disabled: !vm.change.ok, onClick: vm.change.save }]}>
          <label className={fieldClass}>
            {vm.change.unit}
            <NumberField autoFocus size="md" value={vm.change.value} onChange={vm.change.onValue} testId="change-amount" />
          </label>
        </Modal>
      )}
    </div>
  );
}
