"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Extra } from "@/core/projects/extras";
import { NOTE } from "@/core/text/limits";
import { cx, ui } from "../common/widgets";
import { Button, Card, Check, type MenuItem, MoreMenu, Table, TextField } from "../kit";
import { InlineText } from "../common/InlineText";
import s from "./materials.module.css";
import { projectStyles as shared } from "../common/projectStyles";
import { BuyButtons } from "../common/BuyButtons";
import { OrderButton } from "../common/OrderButton";
import { StateCell } from "../common/StateCell";

/**
 * A project's things to get (premobile §2), as a table like its materials: ticked when got, bought or ordered, the text
 * changed where it is, ⋯ for the rest.
 */
export function ExtraRowsView({ extras, canEdit, nameOf, actions, flashing, onState, onRename, onRemove }: {
  extras: readonly Extra[];
  canEdit: boolean;
  /** What a row says. */
  nameOf: (e: Extra) => string;
  /** The row that changed flashes. */
  flashing: (e: Extra) => boolean;
  onState: (e: Extra, state: Extra["state"]) => void;
  onRename: (e: Extra, text: string) => Promise<unknown>;
  onRemove: (e: Extra) => void;
  /** Bought / Ordered / Received of one not got yet. */
  actions?: (e: Extra) => ReactNode;
}) {
  const t = useTranslations("projectsPage");
  return (
    <Table edge="card" actions className={s.extraTable} testId="extra-rows" columns={[{ label: t("toGetItem") }, { label: "" }]}>
      {extras.map((e) => {
        const name = nameOf(e), got = e.state === "got";
        const items: MenuItem[] = [
          ...(e.state === "ordered" ? [{ label: t("checkNotOrdered"), icon: "x" as const, onClick: () => onState(e, "get"), testId: "extra-not-ordered" }] : []),
          ...(e.kind === "item" ? [{ label: t("checkRemove"), icon: "trash" as const, danger: true, onClick: () => onRemove(e), testId: "extra-remove" }] : []),
        ];
        return (
          <tr key={e.id} className={cx(got && s.extraGot, flashing(e) && shared.flash)} data-testid="extra-row" data-state={e.state} data-kind={e.kind}>
            <td>
              <span className={s.extraCell}>
                <Check checked={got} disabled={!canEdit} onChange={(on) => onState(e, on ? "got" : "get")} aria-label={`${t("checkGot")}: ${name}`} testId="extra-got" />
                <span className={s.extraText}>
                  {e.kind === "item"
                    ? <InlineText value={e.text} label={t("checkEdit")} canEdit={canEdit && !got} required max={NOTE} testId="extra-text" onSave={(v) => onRename(e, v)} />
                    : <span>{name}</span>}
                </span>
              </span>
            </td>
            <td className={s.extraState}>
              <span className={s.extraActions}>
                {e.state === "ordered" && <StateCell kind="way" testId="extra-ordered-tag">{t("checkOrdered")}</StateCell>}
                {canEdit && !got && actions?.(e)}
              </span>
              {canEdit && <MoreMenu row label={t("moreFor", { name })} of={name} items={items} />}
            </td>
          </tr>
        );
      })}
    </Table>
  );
}

/**
 * A thing to get's buttons: *Bought* (got it) and *Ordered* while to get, *Received* while on its way.
 */
export function ExtraBuyButtonsView({ state, onGot, onOrder }: { state: Extra["state"]; onGot: () => void; onOrder: () => void }) {
  if (state === "got") return null;
  if (state === "ordered") return <OrderButton step="got" size="sm" onPress={onGot} testId="extra-received" />;
  return <BuyButtons size="sm" onBought={onGot} onOrdered={onOrder} />;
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
