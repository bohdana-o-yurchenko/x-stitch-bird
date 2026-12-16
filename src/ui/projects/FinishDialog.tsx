"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { finishStash, hadOf, leftoverRows, leftOf, withLeft, withUsed, type Leftover } from "@/core/projects/leftovers";
import type { ProjectPlan } from "@/core/projects/plan";
import type { StashItem } from "@/core/stash/stash";
import { projectsStore, snapshot, stashLook, withStatus } from "@/editor/projects";
import { stashStore } from "@/editor/stash";
import { Modal, ui } from "../common/widgets";
import { ColourTable } from "../common/ColourTable";
import s from "./projects.module.css";
import { Stepper, formatNumber } from "../kit";
import { useChange } from "./changes";

/** Beads are counted by tens, floss by half metres (any number can be typed). */
const STEP = { floss: 0.5, beads: 10 };

/**
 * Finishing a project (SPEC §15.71, §15.82): one row per colour it used, from the kit or the stash — what there was,
 * what went into it and what will be left in the stash; the last two are linked (core/projects/leftovers). Its fabric
 * piece is used up. Read once, when it opens (nothing on it changes while it finishes).
 */
export function FinishDialog({ plan: given, stash: givenStash, onClose, onFinished }: { plan: ProjectPlan; stash: StashItem[]; onClose: () => void; /** Finished (and saved): the celebration. */ onFinished?: () => void }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const run = useChange();
  // as it was when opened: finishing changes the stash, and the page's plan with it
  const [plan] = useState(given);
  const [stash] = useState(givenStash);
  const p = plan.project;
  const [rows, setRows] = useState<Leftover[]>(() => leftoverRows(plan, stash, stashLook));
  const unit = (r: Leftover) => t(r.kind === "floss" ? "unitM" : "unitBeads");
  const n = (v: number) => formatNumber(v, locale);
  const change = (next: Leftover) => setRows((list) => list.map((r) => (r.ref === next.ref && r.kind === next.kind ? next : r)));
  /** "kit 6 m + stash 14 m". */
  const from = (r: Leftover) => [r.kit > 0 && t("hadKit", { a: `${n(r.kit)} ${unit(r)}` }), r.stash > 0 && t("hadStash", { a: `${n(r.stash)} ${unit(r)}` })].filter(Boolean).join(" + ");

  const finish = async () => {
    const { put, remove } = finishStash(plan, rows, stash, stashLook);
    const ok = await run(async () => {
      const undo = snapshot({ stash: [...put.map((i) => i.id), ...remove], projects: [p.id] });
      if ((put.length || remove.length) && !(await stashStore.change(put, remove))) return null;
      return (await projectsStore.update(p.id, (q) => withStatus(q, "done"))) ? undo : null;
    }, () => t("finishedToast", { name: p.name }));
    if (!ok) return false;
    onFinished?.();
  };

  const amount = (r: Leftover, value: number, max: number, what: "Used" | "Left", set: (v: number) => void) => (
    <Stepper size="sm" value={value} step={STEP[r.kind]} max={max} clamp unit={unit(r)} locale={locale} testId={`finish-${what.toLowerCase()}`}
      label={`${t(`finish${what}`)} ${r.brand} ${r.code}`} labels={{ dec: t("less", { code: r.code }), inc: t("more", { code: r.code }) }}
      onStep={(d) => set(value + d)} onValue={set} />
  );

  return (
    <Modal title={t("finishTitle", { name: p.name })} wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("finishConfirm"), primary: true, onClick: finish }]}>
      <div className={s.finish} data-testid="finish-dialog">
        {!rows.length && <p className={ui.hint} data-testid="finish-nothing">{t("finishNothing")}</p>}
        {rows.length > 0 && (
          <ColourTable className={s.finishRows} testId="finish-rows" head={[t("colour"), t("finishHad"), t("finishUsed"), t("finishLeft")]}
            rows={rows.map((r) => ({
              key: `${r.kind}:${r.ref}`, hex: r.hex, label: `${r.brand} ${r.code}`, name: r.name === r.code ? undefined : r.name, round: r.kind === "beads",
              cells: [
                <span key="had" className={s.finishHad}><b>{`${n(hadOf(r))} ${unit(r)}`}</b><small>{from(r)}</small></span>,
                amount(r, r.used, hadOf(r), "Used", (v) => change(withUsed(r, v))),
                amount(r, leftOf(r), hadOf(r), "Left", (v) => change(withLeft(r, v))),
              ],
            }))} />
        )}
      </div>
    </Modal>
  );
}
