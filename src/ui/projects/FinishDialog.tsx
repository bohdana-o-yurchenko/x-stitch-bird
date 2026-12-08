"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import { addLeftovers, kitLeftovers, takeFromStash, type ProjectPlan } from "@/core/projects/plan";
import { beadCount, HALF_METRE, threadMetres, type BeadStash, type StashItem, type ThreadStash, newPieceId } from "@/core/stash/stash";
import { projectsStore, stashLook, withStatus } from "@/editor/projects";
import { stashStore } from "@/editor/stash";
import { Modal, cx, ui } from "../common/widgets";
import { BuyTable } from "../common/BuyTable";
import { Card } from "./Card";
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
export function FinishDialog({ plan: given, stash: givenStash, onClose, onFinished }: { plan: ProjectPlan; stash: StashItem[]; onClose: () => void; /** Finished (and saved): the celebration. */ onFinished?: () => void }) {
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
  // a piece still on its way isn't used up
  const piece = plan.fabric?.piece && !plan.fabric.piece.ordered ? plan.fabric.piece : null;
  const [pieceUsed, setPieceUsed] = useState(true);
  /** What's left of the used piece, cm. */
  const [rest, setRest] = useState({ w: "", h: "" });
  const restOk = Number(rest.w) > 0 && Number(rest.h) > 0 && Number(rest.w) <= 1000 && Number(rest.h) <= 1000;
  const [failed, setFailed] = useState(false);
  const n = (v: number) => v.toLocaleString(locale);
  const unit = (r: Row) => t(r.kind === "floss" ? "unitM" : "unitBeads");

  const setUsed = (ref: string, used: number) => setRows((list) => list.map((r) => (r.ref === ref ? { ...r, used: round(Math.min(r.have, Math.max(0, used))) } : r)));
  const finish = async () => {
    // what the stash gives: as set here, colour by colour
    const usedOf = new Map(rows.map((r) => [r.ref, r.used]));
    const taken = { ...plan, threads: plan.threads.map((l) => ({ ...l, fromStash: usedOf.get(l.sub ?? l.need.ref) ?? 0 })), beads: plan.beads.map((l) => ({ ...l, fromStash: usedOf.get(l.sub ?? l.need.ref) ?? 0 })) };
    const changed = takeFromStash(taken, stash, stashLook);
    const put = [...(left.some((l) => l.metres > 0) ? addLeftovers(changed, stash, left) : changed)];
    const remove = piece && pieceUsed ? [piece.id] : [];
    if (piece && pieceUsed && restOk) put.push({ id: newPieceId(piece.ref), what: "fabric", ref: piece.ref, w: Number(rest.w), h: Number(rest.h) });
    if ((put.length || remove.length) && !(await stashStore.change(put, remove))) {
      setFailed(true);
      return false;
    }
    if (!(await projectsStore.update(p.id, (q) => withStatus(q, "done")))) {
      setFailed(true);
      return false;
    }
    onFinished?.();
  };
  const changeLeft = (i: number, by: number) => setLeft((list) => list.map((l, j) => (j === i ? { ...l, metres: Math.max(0, Math.round((l.metres + by) * 2) / 2) } : l)));
  const nothing = !rows.length && !left.length && !piece;

  return (
    <Modal title={t("finishTitle", { name: p.name })} wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("finishConfirm"), primary: true, onClick: finish }]}>
      <div className={s.finish} data-testid="finish-dialog">
        {nothing && <p className={ui.hint}>{t("finishNothing")}</p>}

        {/* the same cards and colour tables as every list of materials */}
        {rows.length > 0 && (
          <Card title={t("finishFromStash")} meta={t("finishFromStashHint")} flush testId="finish-take">
            <BuyTable className={cx(s.cardTable, s.finishRows)} head={[t("colour"), t("finishHad"), t("finishUsed"), t("finishLeft")]}
              rows={rows.map((r) => {
                const step = r.kind === "floss" ? 0.5 : 1;
                return {
                  key: r.ref, hex: r.hex, label: r.label, round: r.kind === "beads",
                  cells: [
                    `${n(r.have)} ${unit(r)}`,
                    <input key="u" className={cx(ui.input, s.finishInput)} type="number" min={0} max={r.have} step={step} value={r.used} aria-label={`${t("finishUsed")} ${r.label}`}
                      onChange={(e) => setUsed(r.ref, Number(e.target.value) || 0)} data-testid="finish-used" />,
                    <input key="l" className={cx(ui.input, s.finishInput)} type="number" min={0} max={r.have} step={step} value={round(r.have - r.used)} aria-label={`${t("finishLeft")} ${r.label}`}
                      onChange={(e) => setUsed(r.ref, r.have - (Number(e.target.value) || 0))} data-testid="finish-left" />,
                  ],
                };
              })} />
          </Card>
        )}

        {left.length > 0 && (
          <Card title={t("leftoversTitle")} meta={t("leftoversHint")} flush testId="finish-leftovers">
            <BuyTable className={cx(s.cardTable, s.finishRows)} head={[t("colour"), t("finishLeftover")]}
              rows={left.map((l, i) => ({
                key: l.need.ref, hex: l.need.hex, label: `${l.need.brand} ${l.need.code}`, name: l.need.name, title: l.need.name,
                cells: [
                  <span key="s" className={s.stepper}>
                    <button type="button" className={cx(ui.btn, ui.sm, s.stepBtn)} disabled={!l.metres} onClick={() => changeLeft(i, -HALF_METRE)} aria-label={t("less", { code: l.need.code })}>−</button>
                    <b className={s.stepperN} data-testid="leftover-amount">{t("metresOnly", { n: l.metres })}</b>
                    <button type="button" className={cx(ui.btn, ui.sm, s.stepBtn)} onClick={() => changeLeft(i, HALF_METRE)} aria-label={t("more", { code: l.need.code })}>+</button>
                  </span>,
                ],
              }))} />
          </Card>
        )}

        {piece && (
          <label className={ui.chk}>
            <input type="checkbox" checked={pieceUsed} onChange={(e) => setPieceUsed(e.target.checked)} data-testid="finish-piece" />
            {t("finishPieceUsed", { w: piece.w, h: piece.h })}
          </label>
        )}
        {piece && pieceUsed && (
          <div className={s.row} data-testid="finish-rest">
            <span className={ui.hint}>{t("finishPieceRest")}</span>
            <input className={cx(ui.input, s.extra)} type="number" min={0} value={rest.w} aria-label={t("width")} placeholder={t("width")} onChange={(e) => setRest({ ...rest, w: e.target.value })} data-testid="finish-rest-w" />
            <span>×</span>
            <input className={cx(ui.input, s.extra)} type="number" min={0} value={rest.h} aria-label={t("height")} placeholder={t("height")} onChange={(e) => setRest({ ...rest, h: e.target.value })} data-testid="finish-rest-h" />
            <span>{t("cm")}</span>
          </div>
        )}
        {failed && <p className={ui.warn} role="alert">{t("notSaved")}</p>}
      </div>
    </Modal>
  );
}
