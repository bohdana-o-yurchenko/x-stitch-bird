"use client";

import { useLocale, useTranslations } from "next-intl";
import { colourLabel } from "@/core/labels/colourLabel";
import { withLeft } from "@/core/projects/leftovers";
import { AmountRow } from "../common/AmountRow";
import { Modal, ui } from "../common/widgets";
import s from "./finishing.module.css";
import type { LeftoversVM } from "./useLeftovers";

/** Floss by half metres, beads by tens, grams one by one (any number can be typed). */
const STEP = { m: 0.5, beads: 10, g: 1 };
const UNIT = { m: "unitM", beads: "unitBeads", g: "unitG" } as const;

export function LeftoversView({ onClose, rows, change, some, save }: LeftoversVM & { onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  return (
    <Modal icon="box" title={t("leftoversTitle")} help="project#leftovers" onClose={onClose}
      buttons={[{ label: t("cancel") }, { label: t("leftoversSave"), primary: true, disabled: !some, onClick: save, testId: "leftovers-save" }]}>
      <div className={s.finish} data-testid="leftovers-dialog">
        <p className={ui.hint}>{t("leftoversHint")}</p>
        <div data-testid="leftovers-rows">
          {rows.map((r) => (
            <AmountRow key={`${r.kind}:${r.ref}`} colour={{ ...colourLabel(r), round: r.kind === "beads" }}
              stepper={{
                value: r.left, step: STEP[r.unit], unit: t(UNIT[r.unit]), locale, testId: "leftovers-left",
                label: `${t("leftoversLeft")} ${r.brand} ${r.code}`, labels: { dec: t("less", { code: r.code }), inc: t("more", { code: r.code }) },
                onStep: (d) => change(withLeft(r, r.left + d)), onValue: (v) => change(withLeft(r, v)),
              }} />
          ))}
        </div>
      </div>
    </Modal>
  );
}
