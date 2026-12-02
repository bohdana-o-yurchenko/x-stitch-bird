"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import { addLeftovers, kitLeftovers, takeFromStash, type ProjectPlan } from "@/core/projects/plan";
import { beadCount, HALF_METRE, threadMetres, type BeadStash, type StashItem, type ThreadStash } from "@/core/stash/stash";
import { projectsStore, stashLook, withStatus } from "@/editor/projects";
import { stashStore } from "@/editor/stash";
import { Modal, cx, ui } from "../common/widgets";
import s from "./projects.module.css";

const round = (n: number) => Math.round(n * 10) / 10;

/** One colour of the stash the project used: what there was, what it took (changeable), so what's left. */
interface Row {
  ref: string;
  kind: "floss" | "beads";
  label: string;
  hex: string;
  have: number;
  used: number;
}

/**
 * Finishing a project (SPEC §15.71, §15.82), on one page — read once, when it opens (nothing on it changes while it
 * finishes). Each colour it took from the stash: what there was, what went into it and what will be left — either
 * changed, the other follows (one knows "10 beads are left" better than "130 were used"). Then, when floss came from
 * the kit, its leftovers to add to the stash (each from 0, by half metres); and its fabric piece, used up or not.
 */
export function FinishDialog({ plan: given, stash: givenStash, onClose }: { plan: ProjectPlan; stash: StashItem[]; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  // as it was when opened: finishing changes the stash, and the page's plan with it
  const [plan] = useState(given);
  const [stash] = useState(givenStash);
  const p = plan.project;
  const [rows, setRows] = useState<Row[]>(() => {
    const have = (ref: string, kind: "floss" | "beads") => stash.reduce((n, i) => n + (i.ref !== ref ? 0
      : kind === "floss" && i.what === "thread" ? threadMetres(i as ThreadStash, { brand: stashLook.brandOf(ref) ?? "" })
      : kind === "beads" && i.what === "bead" ? beadCount(i as BeadStash, { pack: stashLook.packOf(ref) }) : 0), 0);
    const of = (kind: "floss" | "beads") => (kind === "floss" ? plan.threads : plan.beads)
      .filter((l) => l.fromStash > 0)
      .map((l): Row => {
        const ref = l.sub ?? l.need.ref, e = libraryColor(ref), h = round(have(ref, kind));
        return { ref, kind, label: e ? `${e.brand} ${e.code}` : `${l.need.brand} ${l.need.code}`, hex: e?.hex ?? l.need.hex, have: h, used: Math.min(h, round(l.fromStash)) };
      });
    return [...of("floss"), ...of("beads")];
  });
  const [left, setLeft] = useState(() => kitLeftovers(plan));
  const [pieceUsed, setPieceUsed] = useState(true);
  const [failed, setFailed] = useState(false);
  const n = (v: number) => v.toLocaleString(locale);
  const unit = (r: Row) => t(r.kind === "floss" ? "unitM" : "unitBeads");

  const setUsed = (ref: string, used: number) => setRows((list) => list.map((r) => (r.ref === ref ? { ...r, used: round(Math.min(r.have, Math.max(0, used))) } : r)));
  const finish = async () => {
    // what the stash gives: as set here, colour by colour
    const usedOf = new Map(rows.map((r) => [r.ref, r.used]));
    const taken = { ...plan, threads: plan.threads.map((l) => ({ ...l, fromStash: usedOf.get(l.sub ?? l.need.ref) ?? 0 })), beads: plan.beads.map((l) => ({ ...l, fromStash: usedOf.get(l.sub ?? l.need.ref) ?? 0 })) };
    const changed = takeFromStash(taken, stash, stashLook);
    const put = left.some((l) => l.metres > 0) ? addLeftovers(changed, stash, left) : changed;
    const remove = plan.fabric?.piece && pieceUsed ? [plan.fabric.piece.id] : [];
    if ((put.length || remove.length) && !(await stashStore.change(put, remove))) {
      setFailed(true);
      return false;
    }
    if (!(await projectsStore.update(p.id, (q) => withStatus(q, "done")))) {
      setFailed(true);
      return false;
    }
  };
  const changeLeft = (i: number, by: number) => setLeft((list) => list.map((l, j) => (j === i ? { ...l, metres: Math.max(0, Math.round((l.metres + by) * 2) / 2) } : l)));
  const nothing = !rows.length && !left.length && !plan.fabric?.piece;

  return (
    <Modal title={t("finishTitle", { name: p.name })} wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("finishConfirm"), primary: true, onClick: finish }]}>
      <div className={s.finish} data-testid="finish-dialog">
        {nothing && <p className={ui.hint}>{t("finishNothing")}</p>}

        {rows.length > 0 && (
          <section className={s.finishPart}>
            <h3>{t("finishFromStash")}</h3>
            <p className={ui.hint}>{t("finishFromStashHint")}</p>
            <table className={s.finishTable} data-testid="finish-take">
              <thead>
                <tr>
                  <th>{t("colour")}</th>
                  <th>{t("finishHad")}</th>
                  <th>{t("finishUsed")}</th>
                  <th>{t("finishLeft")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const step = r.kind === "floss" ? 0.5 : 1;
                  return (
                    <tr key={r.ref}>
                      <td>
                        <span className={s.colour}>
                          <span className={cx(s.dot, r.kind === "beads" && s.round)} style={{ backgroundColor: r.hex }} />
                          <b>{r.label}</b>
                        </span>
                      </td>
                      <td className={s.num}>{n(r.have)} {unit(r)}</td>
                      <td>
                        <input className={cx(ui.input, s.finishInput)} type="number" min={0} max={r.have} step={step} value={r.used} aria-label={`${t("finishUsed")} ${r.label}`}
                          onChange={(e) => setUsed(r.ref, Number(e.target.value) || 0)} data-testid="finish-used" />
                      </td>
                      <td>
                        <input className={cx(ui.input, s.finishInput)} type="number" min={0} max={r.have} step={step} value={round(r.have - r.used)} aria-label={`${t("finishLeft")} ${r.label}`}
                          onChange={(e) => setUsed(r.ref, r.have - (Number(e.target.value) || 0))} data-testid="finish-left" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}

        {left.length > 0 && (
          <section className={s.finishPart}>
            <h3>{t("leftoversTitle")}</h3>
            <p className={ui.hint}>{t("leftoversHint")}</p>
            <ul className={s.leftovers} data-testid="finish-leftovers">
              {left.map((l, i) => (
                <li key={l.need.ref}>
                  <span className={s.colour}>
                    <span className={s.dot} style={{ backgroundColor: l.need.hex }} />
                    <b>{l.need.brand} {l.need.code}</b>
                  </span>
                  <span className={s.stepper}>
                    <button type="button" className={ui.iconbtn} disabled={!l.metres} onClick={() => changeLeft(i, -HALF_METRE)} aria-label={t("less", { code: l.need.code })}>−</button>
                    <span className={s.amount} data-testid="leftover-amount">{t("metresOnly", { n: l.metres })}</span>
                    <button type="button" className={ui.iconbtn} onClick={() => changeLeft(i, HALF_METRE)} aria-label={t("more", { code: l.need.code })}>+</button>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {plan.fabric?.piece && (
          <label className={ui.chk}>
            <input type="checkbox" checked={pieceUsed} onChange={(e) => setPieceUsed(e.target.checked)} data-testid="finish-piece" />
            {t("finishPieceUsed", { w: plan.fabric.piece.w, h: plan.fabric.piece.h })}
          </label>
        )}
        {failed && <p className={ui.warn} role="alert">{t("notSaved")}</p>}
      </div>
    </Modal>
  );
}
