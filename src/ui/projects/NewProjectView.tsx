"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import { PatternPicker } from "../common/PatternPicker";
import { Icon } from "../common/Icon";
import { Modal, cx, ui } from "../common/widgets";
import { Checkbox, Choices } from "../kit";
import type { NewProjectStep, NewProjectVM } from "./useNewProject";
import s from "./newProject.module.css";

type Props = NewProjectVM & {
  lib: Library;
  onClose: () => void;
  /** The last step, the project's own page. */
  about: ReactNode;
};

export function NewProjectView({ lib, onClose, about, step, setStep, patterns, given, picked, query, setQuery, fromStash, setFromStash, coverage, shown, reading, attached, fromFile, fromDesigns, name, manual, create, datesOk, startFromDesigns, startWithout, choosePattern, openPattern }: Props) {
  const t = useTranslations("projectsPage");
  /** A button that moves to another step (the dialog stays open). */
  const go = (to: NewProjectStep) => () => {
    setStep(to);
    return false;
  };
  const back = (to: NewProjectStep) => ({ label: t("back"), onClick: go(to) });
  const buttons =
    step === "how" ? [{ label: t("cancel") }]
    : step === "pattern" ? [back("how"), { label: t("next"), primary: true, disabled: !picked, onClick: go("about") }]
    : [...(given ? [{ label: t("cancel") }] : [back(manual || attached ? "how" : "pattern")]), { label: t("create"), primary: true, disabled: (manual && !name.trim()) || !datesOk || reading, onClick: create }];

  return (
    <Modal title={t(step === "pattern" ? "pickPattern" : step === "about" ? "aboutProject" : "newTitle")} wide={step !== "how"} locked={reading} onClose={onClose} buttons={buttons}>
      <div key={step} className={cx(s.wizard, step === "how" && s.wizardHow)} data-testid={`new-project-${step}`}>
        {step === "how" && (
          <Choices label={t("newTitle")} items={[
            ...(fromDesigns ? [{
              key: "pattern", testId: "new-from-pattern", icon: <Icon name="grid" />, title: t("fromPattern"),
              hint: patterns.length ? t("fromPatternHint") : t("noPatterns"), disabled: !patterns.length,
              onClick: startFromDesigns,
            }] : []),
            { key: "file", testId: "new-from-file", icon: <Icon name="file" />, title: t("fromFile"), hint: t("fromFileHint"), busy: reading, onClick: () => void fromFile() },
            {
              key: "none", testId: "new-without-pattern", icon: <Icon name="box" />, title: t("withoutPattern"), hint: t("withoutPatternHint"),
              onClick: startWithout,
            },
          ]} />
        )}

        {step === "pattern" && (
          <PatternPicker lib={lib} items={shown} query={query} onQuery={setQuery} coverage={coverage} picked={picked} testId="pick-patterns"
            tools={coverage && (
              <Checkbox onChange={(v) => setFromStash(v)} checked={fromStash} testId="pick-from-stash">
                {t("sortFromStash")}
              </Checkbox>
            )}
            onPick={choosePattern}
            onOpen={openPattern}
            empty={<p className={ui.hint}>{t("noMatch")}</p>} />
        )}

        {step === "about" && about}
      </div>
    </Modal>
  );
}
