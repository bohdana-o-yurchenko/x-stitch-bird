"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Extra } from "@/core/projects/extras";
import type { ProjectPlan } from "@/core/projects/plan";
import { NOTE } from "@/core/text/limits";
import type { Project } from "@/core/projects/projects";
import { cx, ui } from "../common/widgets";
import { Button, Card, Checkbox, Menu, Table, Tag, TextField, iconButtonClass, type MenuItem } from "../kit";
import { useFlash } from "./changes";
import { InlineText } from "./InlineTextView";
import s from "./projects.module.css";
import { extraKey, useExtras } from "./useExtras";
import { GetButtons } from "../stash/ShopControls";

/**
 * A project's things to get (premobile §2), as a table like its materials: ticked when got, *Ordered* said when it is
 * (ordering is done in What to buy), the text changed where it is, ⋯ for the rest.
 */
export function ExtraRows({ p, extras, canEdit }: { p: Project; extras: readonly Extra[]; canEdit: boolean }) {
  const t = useTranslations("projectsPage");
  const ex = useExtras(p);
  const flashing = useFlash();
  return (
    <Table edge="card" className={s.extraTable} testId="extra-rows" columns={[{ label: t("toGetItem") }, { label: "" }, {}]}>
      {extras.map((e) => {
        const name = ex.nameOf(e), got = e.state === "got";
        const items: MenuItem[] = [
          ...(e.state === "ordered" ? [{ label: t("checkNotOrdered"), onClick: () => void ex.setState(e, "get"), testId: "extra-not-ordered" }] : []),
          ...(e.kind === "item" ? [{ label: t("checkRemove"), onClick: () => void ex.remove(e), testId: "extra-remove" }] : []),
        ];
        return (
          <tr key={e.id} className={cx(got && s.extraGot, flashing.has(extraKey(p, e)) && s.flash)} data-testid="extra-row" data-state={e.state} data-kind={e.kind}>
            <td>
              <span className={s.extraCell}>
                <Checkbox checked={got} disabled={!canEdit} onChange={(on) => void ex.setState(e, on ? "got" : "get")} aria-label={`${t("checkGot")}: ${name}`} testId="extra-got" />
                <span className={s.extraText}>
                  {e.kind === "item"
                    ? <InlineText value={e.text} label={t("checkEdit")} canEdit={canEdit && !got} required max={NOTE} testId="extra-text" onSave={(v) => ex.rename(e, v)} />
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
 * while to get, *Received* while on its way; `onGot` once it's got (the row stays, ticked, until the page is left).
 */
export function ExtraBuyButtons({ p, extra: e, onGot }: { p: Project; extra: Extra; onGot: () => void }) {
  const t = useTranslations("projectsPage");
  const ex = useExtras(p);
  const got = async () => {
    if (await ex.setState(e, "got")) onGot();
  };
  if (e.state === "got") return null;
  if (e.state === "ordered") return <Button size="sm" className={s.rowAction} onClick={() => void got()} testId="extra-received">{t("received")}</Button>;
  return <GetButtons onBuy={() => void got()} onOrder={() => void ex.setState(e, "ordered")} />;
}

/** Its ⋯ there: not ordered after all; a checklist item removed. */
export function ExtraBuyMenu({ p, extra: e, name }: { p: Project; extra: Extra; name: string }) {
  const t = useTranslations("projectsPage");
  const ex = useExtras(p);
  const items: MenuItem[] = [
    ...(e.state === "ordered" ? [{ label: t("cancelOrder"), onClick: () => void ex.setState(e, "get"), testId: "extra-not-ordered" }] : []),
    ...(e.kind === "item" && e.state !== "got" ? [{ label: t("checkRemove"), onClick: () => void ex.remove(e), testId: "extra-remove" }] : []),
  ];
  return items.length ? <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name })} label="⋯" items={items} /> : null;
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
    <Card title={t("toGetTitle")} testId="project-extras" flush>
      {pp.extras.length > 0 ? <ExtraRows p={p} extras={pp.extras} canEdit={canEdit} /> : <p className={cx(ui.hint, s.extrasPad)} data-testid="extras-empty">{t("checkEmpty")}</p>}
      {canEdit && <div className={s.extrasPad}><AddRow p={p} /></div>}
    </Card>
  );
}
