"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Extra } from "@/core/projects/extras";
import type { ProjectPlan } from "@/core/projects/plan";
import { NOTE } from "@/core/text/limits";
import type { Project } from "@/core/projects/projects";
import { cx, ui } from "../common/widgets";
import { Button, Card, Checkbox, Menu, Tag, TextField, iconButtonClass, type MenuItem } from "../kit";
import { useFlash } from "./changes";
import { InlineText } from "./ProjectInfo";
import s from "./projects.module.css";
import { extraKey, useExtras } from "./useExtras";

/**
 * A project's things to get, one row each (premobile §2): ticked when got, *Ordered* as a reminder, the text changed
 * where it is, ⋯ for the rest. The same rows on the project's page and on Shopping.
 */
export function ExtraRows({ p, extras, canEdit }: { p: Project; extras: readonly Extra[]; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  const ex = useExtras(p);
  const flashing = useFlash();
  return (
    <ul className={s.extraRows} data-testid="extra-rows">
      {extras.map((e) => {
        const name = ex.nameOf(e), got = e.state === "got";
        const items: MenuItem[] = [
          ...(e.state === "ordered" ? [{ label: t("checkNotOrdered"), onClick: () => void ex.setState(e, "get"), testId: "extra-not-ordered" }] : []),
          ...(e.kind === "item" ? [{ label: t("checkRemove"), onClick: () => void ex.remove(e), testId: "extra-remove" }] : []),
        ];
        return (
          <li key={e.id} className={cx(s.extraRow, got && s.extraGot, flashing.has(extraKey(p, e)) && s.flash)} data-testid="extra-row" data-state={e.state} data-kind={e.kind}>
            <Checkbox checked={got} disabled={!canEdit} onChange={(on) => void ex.setState(e, on ? "got" : "get")} aria-label={`${t("checkGot")}: ${name}`} testId="extra-got" />
            <span className={s.extraText}>
              {e.kind === "item"
                ? <InlineText value={e.text} label={t("checkEdit")} canEdit={canEdit && !got} required max={NOTE} testId="extra-text" onSave={(v) => ex.rename(e, v)} />
                : <span>{name}</span>}
            </span>
            <span className={s.extraState}>
              {e.state === "ordered" ? <Tag tone="accent" testId="extra-ordered-tag">{t("checkOrdered")}</Tag>
                : e.state === "get" && canEdit ? <Button size="sm" onClick={() => void ex.setState(e, "ordered")} testId="extra-order">{t("checkOrdered")}</Button> : null}
            </span>
            <span className={s.extraMenu}>
              {canEdit && items.length > 0 && <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name })} label="⋯" items={items} />}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** The add row: a text and Add (Enter does it). */
function AddRow({ p }: { p: Project }) {
  const t = useTranslations("projectsPage");
  const ex = useExtras(p);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const add = async () => {
    const v = text.trim();
    if (!v || busy) return;
    setBusy(true);
    if (await ex.add(v)) setText("");
    setBusy(false);
  };
  return (
    <form className={s.extraAdd} onSubmit={(e) => {
      e.preventDefault();
      void add();
    }}>
      <TextField aria-label={t("checkText")} placeholder={t("checkPlaceholder")} maxLength={NOTE} value={text} onChange={setText} testId="check-input" />
      <Button type="submit" size="sm" busy={busy} disabled={!text.trim()} testId="check-add">{t("checkAdd")}</Button>
    </form>
  );
}

/** A project's "To get" card (after its materials): the one-off base, then the checklist, then the add row. */
export function Extras({ pp, canEdit }: { pp: ProjectPlan; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  const p = pp.project;
  // read only with nothing in it: nothing to show
  if (!canEdit && !pp.extras.length) return null;
  return (
    <Card title={t("toGetTitle")} testId="project-extras">
      <div className={s.extras}>
        {pp.extras.length > 0 ? <ExtraRows p={p} extras={pp.extras} canEdit={canEdit} /> : <p className={ui.hint} data-testid="extras-empty">{t("checkEmpty")}</p>}
        {canEdit && <AddRow p={p} />}
      </div>
    </Card>
  );
}
