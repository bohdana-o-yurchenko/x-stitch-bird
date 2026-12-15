"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Extra } from "@/core/projects/extras";
import { NOTE } from "@/core/text/limits";
import { cx, ui } from "../common/widgets";
import { Button, Card, Checkbox, Menu, Table, Tag, TextField, iconButtonClass, type MenuItem } from "../kit";
import { InlineText } from "./InlineTextView";
import s from "./projects.module.css";
import { GetButtons } from "../stash/ShopControls";

/**
 * A project's things to get (premobile §2), as a table like its materials: ticked when got, *Ordered* said when it is
 * (ordering is done in What to buy), the text changed where it is, ⋯ for the rest.
 */
export function ExtraRowsView({ extras, canEdit, nameOf, flashing, onState, onRename, onRemove }: {
  extras: readonly Extra[];
  canEdit: boolean;
  /** What a row says. */
  nameOf: (e: Extra) => string;
  /** The row that changed flashes. */
  flashing: (e: Extra) => boolean;
  onState: (e: Extra, state: Extra["state"]) => void;
  onRename: (e: Extra, text: string) => Promise<unknown>;
  onRemove: (e: Extra) => void;
}) {
  const t = useTranslations("projectsPage");
  return (
    <Table edge="card" className={s.extraTable} testId="extra-rows" columns={[{ label: t("toGetItem") }, { label: "" }, {}]}>
      {extras.map((e) => {
        const name = nameOf(e), got = e.state === "got";
        const items: MenuItem[] = [
          ...(e.state === "ordered" ? [{ label: t("checkNotOrdered"), onClick: () => onState(e, "get"), testId: "extra-not-ordered" }] : []),
          ...(e.kind === "item" ? [{ label: t("checkRemove"), onClick: () => onRemove(e), testId: "extra-remove" }] : []),
        ];
        return (
          <tr key={e.id} className={cx(got && s.extraGot, flashing(e) && s.flash)} data-testid="extra-row" data-state={e.state} data-kind={e.kind}>
            <td>
              <span className={s.extraCell}>
                <Checkbox checked={got} disabled={!canEdit} onChange={(on) => onState(e, on ? "got" : "get")} aria-label={`${t("checkGot")}: ${name}`} testId="extra-got" />
                <span className={s.extraText}>
                  {e.kind === "item"
                    ? <InlineText value={e.text} label={t("checkEdit")} canEdit={canEdit && !got} required max={NOTE} testId="extra-text" onSave={(v) => onRename(e, v)} />
                    : <span>{name}</span>}
                </span>
              </span>
            </td>
            <td className={s.extraState}>{e.state === "ordered" && <Tag tone="accent" testId="extra-ordered-tag">{t("checkOrdered")}</Tag>}</td>
            <td className={s.rowMenu}>
              {canEdit && items.length > 0 && <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name })} label="⋯" items={items} />}
            </td>
          </tr>
        );
      })}
    </Table>
  );
}

/**
 * What to buy (one project's or Shopping): a thing to get as the other rows there are — *Bought* (got it) and *Ordered*
 * while to get, *Received* while on its way.
 */
export function ExtraBuyButtonsView({ state, onGot, onOrder }: { state: Extra["state"]; onGot: () => void; onOrder: () => void }) {
  const t = useTranslations("projectsPage");
  if (state === "got") return null;
  if (state === "ordered") return <Button size="sm" className={s.rowAction} onClick={onGot} testId="extra-received">{t("received")}</Button>;
  return <GetButtons onBuy={onGot} onOrder={onOrder} />;
}

/** Its ⋯ there: not ordered after all; a checklist item removed. */
export function ExtraBuyMenuView({ extra: e, name, onNotOrdered, onRemove }: { extra: Extra; name: string; onNotOrdered: () => void; onRemove: () => void }) {
  const t = useTranslations("projectsPage");
  const items: MenuItem[] = [
    ...(e.state === "ordered" ? [{ label: t("cancelOrder"), onClick: onNotOrdered, testId: "extra-not-ordered" }] : []),
    ...(e.kind === "item" && e.state !== "got" ? [{ label: t("checkRemove"), onClick: onRemove, testId: "extra-remove" }] : []),
  ];
  return items.length ? <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name })} label="⋯" items={items} /> : null;
}

/** The add row: a text and Add (Enter does it). */
export function AddExtraView({ text, busy, onText, onAdd }: { text: string; busy: boolean; onText: (v: string) => void; onAdd: () => void }) {
  const t = useTranslations("projectsPage");
  return (
    <form className={s.extraAdd} onSubmit={(e) => {
      e.preventDefault();
      onAdd();
    }}>
      <TextField aria-label={t("checkText")} placeholder={t("checkPlaceholder")} maxLength={NOTE} value={text} onChange={onText} testId="check-input" />
      <Button type="submit" size="sm" busy={busy} disabled={!text.trim()} testId="check-add">{t("checkAdd")}</Button>
    </form>
  );
}

/** A project's "To get" card (after its materials): the one-off base, then the checklist, then the add row. */
export function ExtrasView({ empty, rows, addRow }: { empty: boolean; rows: ReactNode; addRow: ReactNode }) {
  const t = useTranslations("projectsPage");
  return (
    <Card title={t("toGetTitle")} testId="project-extras" flush>
      {!empty ? rows : <p className={cx(ui.hint, s.extrasPad)} data-testid="extras-empty">{t("checkEmpty")}</p>}
      {addRow && <div className={s.extrasPad}>{addRow}</div>}
    </Card>
  );
}
