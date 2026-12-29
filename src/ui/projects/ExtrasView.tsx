"use client";

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import type { Extra } from "@/core/projects/extras";
import { NOTE } from "@/core/text/limits";
import { ui } from "../common/widgets";
import { GetRow } from "../common/GetRow";
import { Group } from "../common/Group";
import type { BuyAction } from "../common/OrderButton";
import { Button, type MenuItem, TextField } from "../kit";
import s from "./materials.module.css";

/**
 * A project's things to get (premobile §2), rows like its materials: what state each is in, the rest in ⋯ (its text is
 * typed where it stands). `buying`: with the answers, what's on its way in the group of its own (`way`).
 */
export function ExtraRowsView({ extras, canEdit, buying, way, nameOf, onState, buttons, onRename, onRemove }: {
  extras: readonly Extra[];
  canEdit: boolean;
  buying: boolean;
  way: HTMLElement | null;
  /** What a row says. */
  nameOf: (e: Extra) => string;
  onState: (e: Extra, state: Extra["state"]) => void;
  /** In To buy. */
  buttons: (e: Extra) => { bought?: BuyAction; order?: BuyAction; receive?: BuyAction };
  onRename: (e: Extra, text: string) => Promise<unknown>;
  onRemove: (e: Extra) => void;
}) {
  const t = useTranslations("projectsPage");
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const row = (e: Extra) => {
    const state = <span data-testid="extra-state" data-state={e.state}>{t(e.state === "got" ? "checkGot" : e.state === "ordered" ? "extraComing" : "extraShort")}</span>;
    const items: MenuItem[] = [
      e.state === "got" ? { label: t("checkNotGot"), icon: "undo", onClick: () => onState(e, "get"), testId: "extra-not-got" }
        : { label: t("checkGot"), icon: "check", onClick: () => onState(e, "got"), testId: "extra-got" },
      ...(e.state === "get" ? [{ label: t("checkOrdered"), icon: "cart" as const, onClick: () => onState(e, "ordered"), testId: "extra-order" }] : []),
      ...(e.state === "ordered" ? [{ label: t("checkNotOrdered"), icon: "x" as const, onClick: () => onState(e, "get"), testId: "extra-not-ordered" }] : []),
      ...(e.kind === "item" ? [
        { label: t("checkEdit"), icon: "edit" as const, onClick: () => setEditing({ id: e.id, text: e.text }), testId: "extra-edit" },
        { label: t("checkRemove"), icon: "trash" as const, danger: true, onClick: () => onRemove(e), testId: "extra-remove" },
      ] : []),
    ];
    if (editing?.id === e.id) {
      const save = async () => {
        setEditing(null);
        const text = editing.text.trim();
        if (text && text !== e.text) await onRename(e, text);
      };
      return (
        <li key={e.id} data-testid="extra-row">
          <form className={s.add} onSubmit={(ev) => {
            ev.preventDefault();
            void save();
          }}>
            <TextField className={s.grow} autoFocus aria-label={t("checkText")} maxLength={NOTE} value={editing.text} onChange={(text) => setEditing({ id: e.id, text })}
              onBlur={() => void save()} onKeyDown={(ev) => ev.key === "Escape" && setEditing(null)} testId="extra-text-input" />
          </form>
        </li>
      );
    }
    const { bought, order, receive } = buttons(e);
    return (
      <GetRow key={e.id} moveAs={`extra ${e.id}`} testId="extra-row" view={buying ? "buy" : "all"} read={!canEdit} thing={{ title: nameOf(e) }} menu={items}
        state={e.state === "got" ? "got" : e.state === "ordered" ? "way" : "get"}
        kind={e.state === "got" ? "ok" : e.state === "ordered" ? "way" : "miss"} word={state}
        onBought={bought} onOrdered={order} onReceived={receive} />
    );
  };
  const onWay = buying ? extras.filter((e) => e.state === "ordered") : [];
  return (
    <>
      <ul className={s.list} data-testid="extra-rows">{extras.filter((e) => !onWay.includes(e)).map(row)}</ul>
      {way && createPortal(onWay.map(row), way)}
    </>
  );
}

/** The add row: a text and Add (Enter does it). */
export function AddExtraView({ text, busy, onText, onAdd }: { text: string; busy: boolean; onText: (v: string) => void; onAdd: () => void }) {
  const t = useTranslations("projectsPage");
  return (
    <form className={s.add} data-move="add extra" onSubmit={(e) => {
      e.preventDefault();
      onAdd();
    }}>
      <TextField className={s.grow} aria-label={t("checkText")} placeholder={t("checkPlaceholder")} maxLength={NOTE} value={text} onChange={onText} testId="check-input" />
      <Button type="submit" busy={busy} disabled={!text.trim()} testId="check-add">{t("checkAdd")}</Button>
    </form>
  );
}

/** A project's "To get" (after its materials): the checklist, then the add row. `hidden`: all of it is on its way, shown there. */
export function ExtrasView({ empty, hidden, rows, addRow }: { empty: boolean; hidden: boolean; rows: ReactNode; addRow: ReactNode }) {
  const t = useTranslations("projectsPage");
  return (
    <div className={s.part} hidden={hidden}>
      <Group title={t("toGetTitle")} icon="list" testId="project-extras">
        {!empty ? rows : <p className={ui.hint} data-testid="extras-empty" data-move="hint extras">{t("checkEmpty")}</p>}
        {addRow}
      </Group>
    </div>
  );
}
