"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { addLeftovers, kitLeftovers, takeFromStash, type ProjectPlan } from "@/core/projects/plan";
import { HALF_METRE, type StashItem } from "@/core/stash/stash";
import { projectsStore, stashLook, withStatus } from "@/editor/projects";
import { stashStore } from "@/editor/stash";
import { Modal, cx, ui } from "../common/widgets";
import s from "./projects.module.css";

/**
 * Finishing a project (SPEC §15.71), in two steps. First what it booked comes out of the stash — listed — and its
 * fabric piece is used up. Then, when floss came from the kit, its leftovers: each kit colour guessed at 15 % of what
 * it needed (to half a metre), changed with − / +; *Add to my stash* puts them in, *Skip* doesn't. Either finishes.
 */
export function FinishDialog({ plan, stash, onClose }: { plan: ProjectPlan; stash: StashItem[]; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [step, setStep] = useState<"take" | "leftovers">("take");
  const [left, setLeft] = useState(() => kitLeftovers(plan));
  const [failed, setFailed] = useState(false);
  const p = plan.project;
  const taken = [
    ...plan.threads.filter((l) => l.booked > 0).map((l) => `${l.need.brand} ${l.need.code} — ${t("metresOnly", { n: l.booked })}`),
    ...plan.beads.filter((l) => l.booked > 0).map((l) => `${l.need.brand} ${l.need.code} — ${t("beadsN", { n: Math.ceil(l.booked) })}`),
    ...(plan.fabric?.piece ? [t("pieceUsed", { w: plan.fabric.piece.w, h: plan.fabric.piece.h })] : []),
  ];

  const finish = async (withLeftovers: boolean) => {
    const changed = takeFromStash(plan, stash, stashLook);
    const put = withLeftovers ? addLeftovers(changed, stash, left) : changed;
    const remove = plan.fabric?.piece ? [plan.fabric.piece.id] : [];
    if ((put.length || remove.length) && !(await stashStore.change(put, remove))) {
      setFailed(true);
      return false;
    }
    if (!(await projectsStore.put(withStatus(p, "done")))) {
      setFailed(true);
      return false;
    }
  };
  const change = (i: number, by: number) => setLeft((list) => list.map((l, j) => (j === i ? { ...l, metres: Math.max(0, Math.round((l.metres + by) * 2) / 2) } : l)));
  const total = left.reduce((n, l) => n + l.metres, 0);

  if (step === "take")
    return (
      <Modal title={t("finishTitle", { name: p.name })} onClose={onClose} buttons={[
        { label: t("cancel") },
        left.length ? { label: t("next"), primary: true, onClick: () => {
          setStep("leftovers");
          return false;
        } } : { label: t("finishConfirm"), primary: true, onClick: () => finish(false) },
      ]}>
        <div className={s.form} data-testid="finish-dialog">
          {taken.length ? (
            <>
              <p>{t("finishTakes")}</p>
              <ul className={s.buy}>{taken.map((x) => <li key={x}>{x}</li>)}</ul>
            </>
          ) : <p>{t("finishNothing")}</p>}
          {failed && <p className={ui.warn} role="alert">{t("notSaved")}</p>}
        </div>
      </Modal>
    );

  return (
    <Modal title={t("leftoversTitle")} onClose={onClose} buttons={[
      { label: t("skip"), onClick: () => finish(false) },
      { label: t("addToStash"), primary: true, disabled: !total, onClick: () => finish(true) },
    ]}>
      <div className={s.form} data-testid="finish-leftovers">
        <p className={ui.hint}>{t("leftoversHint")}</p>
        <ul className={s.leftovers}>
          {left.map((l, i) => (
            <li key={l.need.ref}>
              <span className={s.colour}>
                <span className={s.dot} style={{ backgroundColor: l.need.hex }} />
                <b>{l.need.brand} {l.need.code}</b>
              </span>
              <span className={s.stepper}>
                <button type="button" className={cx(ui.btn, ui.sm)} disabled={!l.metres} onClick={() => change(i, -HALF_METRE)} aria-label={t("less", { code: l.need.code })}>−</button>
                <span className={s.amount} data-testid="leftover-amount">{t("metresOnly", { n: l.metres })}</span>
                <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => change(i, HALF_METRE)} aria-label={t("more", { code: l.need.code })}>+</button>
              </span>
            </li>
          ))}
        </ul>
        {failed && <p className={ui.warn} role="alert">{t("notSaved")}</p>}
      </div>
    </Modal>
  );
}
