"use client";

import { useTranslations } from "next-intl";
import { Modal, cx } from "../common/widgets";
import { GetRow } from "../common/GetRow";
import { Group } from "../common/Group";
import { CutSelect } from "../common/CutSelect";
import { rowStyles } from "../common/materialRowStyles";
import { Button, Card, Field, Icon, motion, NumberField, Placeholder, Stepper, useDevice, useSlidingList } from "../kit";
import type { OrderingVM, OrderRowVM } from "./useOrdering";
import s from "./ordering.module.css";

const key = (r: OrderRowVM) => r.key;

/** `slideAs`: the colour when this is its one row, so a row ordered moves to On its way. */
function Row({ row, canEdit, slideAs }: { row: OrderRowVM; canEdit: boolean; slideAs: string }) {
  const touch = useDevice() !== "laptop";
  const { item, stepper, size } = row;
  const { order, receive } = row.buttons;
  return (
    <GetRow view="order" testId="order-row" dataRef={item.id} slideAs={slideAs} read={!canEdit} state={row.section === "way" ? "way" : "get"}
      thing={{ hex: item.hex ?? undefined, round: item.round, cloth: item.cloth, code: item.label, title: item.name, mark: item.note }}
      kind={row.dot} word={row.line1} wordNote={row.line2}
      amount={stepper ? <Stepper size={touch ? "lg" : "md"} {...stepper} unit={undefined} /> : size && <CutSelect size={touch ? "lg" : "md"} value={size.value} choices={size.choices} onChange={size.onChange} testId="piece-size" />}
      onOrdered={order} onReceived={receive} menu={row.menu} />
  );
}

/** To order, then On its way: two groups that fold, their rows, and the totals with Copy list. */
export function OrderingView({ vm, canEdit, closed }: {
  vm: OrderingVM;
  canEdit: boolean;
  /** Which of the two groups are folded, remembered. */
  closed: { isClosed: (id: string) => boolean; setClosed: (id: string, closed: boolean) => void };
}) {
  const t = useTranslations("stash");
  const tc = useTranslations("common");
  const shown = useSlidingList(vm.rows, key);
  const perColour = new Map<string, number>();
  for (const r of shown) perColour.set(r.item.id, (perColour.get(r.item.id) ?? 0) + 1);
  if (!shown.length) return <Placeholder art="sleep" testId="ordering-empty" title={t("orderEmpty")} hint={t("orderEmptyHint")} />;
  const section = (id: "todo" | "way", count: number) => {
    const rows = shown.filter((r) => r.section === id);
    return (
      <Group title={t(`sec_${id}`)} count={count} icon={id === "todo" ? "cart" : "truck"} hint={t(`sec_${id}_hint`)} testId={`order-${id}`}
        open={!closed.isClosed(id)} onToggle={(open) => closed.setClosed(id, !open)}>
        <ul className={rowStyles.list}>
          {rows.map((r) => <Row key={r.key} row={r} canEdit={canEdit} slideAs={`order-${perColour.get(r.item.id)! > 1 ? r.key : r.item.id}`} />)}
        </ul>
      </Group>
    );
  };
  return (
    <div className={cx(s.ordering, motion.fadeIn)} data-testid="ordering">
      {section("todo", vm.todo)}
      {section("way", vm.way)}
      <Card block>
        <div className={s.foot} data-testid="order-foot">
          <Icon name="cart" />
          <span className={s.sum}><b>{vm.footTodo}</b> <small>{vm.footWay}</small></span>
          <Button icon="copy" onClick={vm.copy} disabled={!vm.todo} testId="copy-list">{t("copyList")}</Button>
        </div>
      </Card>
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
