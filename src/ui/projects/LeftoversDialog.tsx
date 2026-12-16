"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { addLeftovers, kitLeftovers, withLeft, type KitLeftover } from "@/core/projects/leftovers";
import type { ProjectPlan } from "@/core/projects/plan";
import { snapshot } from "@/editor/projects";
import { stashStore } from "@/editor/stash";
import { Modal, ui } from "../common/widgets";
import { ColourTable } from "../common/ColourTable";
import { Stepper } from "../kit";
import { useChange } from "./changes";
import s from "./projects.module.css";

/** Floss by half metres, beads by tens, grams one by one (any number can be typed). */
const STEP = { m: 0.5, beads: 10, g: 1 };
const UNIT = { m: "unitM", beads: "unitBeads", g: "unitG" } as const;

/**
 * What's left of a finished project's kit (SPEC §15.107): one row per floss or bead colour taken from the kit, how much
 * is left (0: nothing) — added to the stash. Opened from the congratulations; the project is already finished.
 */
export function LeftoversDialog({ plan, onClose }: { plan: ProjectPlan; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const run = useChange();
  const [rows, setRows] = useState<KitLeftover[]>(() => kitLeftovers(plan));
  const change = (next: KitLeftover) => setRows((list) => list.map((r) => (r.ref === next.ref && r.kind === next.kind ? next : r)));
  const some = rows.filter((r) => r.left > 0).length;

  const save = async () => {
    // the stash as it is now: finishing has already taken what the project set aside
    const put = addLeftovers(rows, [...(stashStore.get().items?.values() ?? [])]);
    if (!put.length) return;
    const ok = await run(async () => {
      const undo = snapshot({ stash: put.map((i) => i.id) });
      return (await stashStore.change(put, [])) ? undo : null;
    }, () => t("leftoversToast", { n: some }));
    if (!ok) return false;
  };

  return (
    <Modal title={t("leftoversTitle")} onClose={onClose}
      buttons={[{ label: t("cancel") }, { label: t("leftoversSave"), primary: true, disabled: !some, onClick: save, testId: "leftovers-save" }]}>
      <div className={s.finish} data-testid="leftovers-dialog">
        <p className={ui.hint}>{t("leftoversHint")}</p>
        <ColourTable className={s.finishRows} testId="leftovers-rows" head={[t("colour"), t("leftoversLeft")]}
          rows={rows.map((r) => ({
            key: `${r.kind}:${r.ref}`, hex: r.hex, label: `${r.brand} ${r.code}`, name: r.name === r.code ? undefined : r.name, round: r.kind === "beads",
            cells: [
              <Stepper key="left" size="sm" value={r.left} step={STEP[r.unit]} min={0} clamp unit={t(UNIT[r.unit])} locale={locale} testId="leftovers-left"
                label={`${t("leftoversLeft")} ${r.brand} ${r.code}`} labels={{ dec: t("less", { code: r.code }), inc: t("more", { code: r.code }) }}
                onStep={(d) => change(withLeft(r, r.left + d))} onValue={(v) => change(withLeft(r, v))} />,
            ],
          }))} />
      </div>
    </Modal>
  );
}
