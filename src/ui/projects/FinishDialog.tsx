"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { takeFromStash, type ProjectPlan } from "@/core/projects/plan";
import { emptyThread, HALF_METRE, type StashItem, type ThreadStash } from "@/core/stash/stash";
import { projectsStore, stashLook, withStatus } from "@/editor/projects";
import { stashStore } from "@/editor/stash";
import { Modal, ui } from "../common/widgets";
import s from "./projects.module.css";

/**
 * Finishing a project (SPEC §15.71): what it booked comes out of the stash — listed first — and its fabric piece is
 * used up. Optionally, the kit's floss leftovers go into the stash (as leftovers). Then the project is done.
 */
export function FinishDialog({ plan, stash, onClose }: { plan: ProjectPlan; stash: StashItem[]; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [leftovers, setLeftovers] = useState(true);
  const [failed, setFailed] = useState(false);
  const p = plan.project;
  const taken = [
    ...plan.threads.filter((l) => l.booked > 0).map((l) => `${l.need.brand} ${l.need.code} — ${t("metres", { n: l.booked, skeins: 0 }).split(" (")[0]}`),
    ...plan.beads.filter((l) => l.booked > 0).map((l) => `${l.need.brand} ${l.need.code} — ${t("beadsN", { n: Math.ceil(l.booked) })}`),
    ...(plan.fabric?.piece ? [t("pieceUsed", { w: plan.fabric.piece.w, h: plan.fabric.piece.h })] : []),
  ];
  const kitThreads = plan.threads.filter((l) => l.source === "kit");

  const finish = async () => {
    const changed = new Map(takeFromStash(plan, stash, stashLook).map((i) => [i.id, i]));
    if (leftovers)
      for (const l of kitThreads) {
        const was = (changed.get(`stash:${l.need.ref}`) ?? stash.find((i) => i.what === "thread" && i.ref === l.need.ref) ?? emptyThread(l.need.ref)) as ThreadStash;
        changed.set(was.id, { ...was, metres: was.metres + HALF_METRE });
      }
    const remove = plan.fabric?.piece ? [plan.fabric.piece.id] : [];
    if ((changed.size || remove.length) && !(await stashStore.change([...changed.values()], remove))) {
      setFailed(true);
      return false;
    }
    if (!(await projectsStore.put(withStatus(p, "done")))) {
      setFailed(true);
      return false;
    }
  };

  return (
    <Modal title={t("finishTitle", { name: p.name })} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("finishConfirm"), primary: true, onClick: finish }]}>
      <div className={s.form} data-testid="finish-dialog">
        {taken.length ? (
          <>
            <p>{t("finishTakes")}</p>
            <ul className={s.buy}>{taken.map((x) => <li key={x}>{x}</li>)}</ul>
          </>
        ) : <p>{t("finishNothing")}</p>}
        {kitThreads.length > 0 && (
          <label className={ui.chk}>
            <input type="checkbox" checked={leftovers} onChange={(e) => setLeftovers(e.target.checked)} data-testid="finish-leftovers" />
            {t("finishLeftovers", { n: kitThreads.length })}
          </label>
        )}
        {failed && <p className={ui.warn} role="alert">{t("notSaved")}</p>}
      </div>
    </Modal>
  );
}
