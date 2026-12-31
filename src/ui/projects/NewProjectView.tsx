"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import { Modal, cx } from "../common/widgets";
import { Choices } from "../kit";
import { DesignPickView } from "./DesignPickView";
import type { NewProjectStep, NewProjectVM } from "./useNewProject";
import s from "./newProject.module.css";

type Props = NewProjectVM & {
  lib: Library;
  onClose: () => void;
  /** The last step, the project's own page. */
  about: ReactNode;
};

export function NewProjectView({ lib, onClose, about, step, setStep, patterns, patternsFailed, onRetryPatterns, given, picked, pick, reading, attached, fromFile, fromDesigns, name, manual, create, datesOk, startFromDesigns, startWithout, choosePattern, openPattern }: Props) {
  const t = useTranslations("projectsPage");
  /** A button that moves to another step (the dialog stays open). */
  const go = (to: NewProjectStep) => () => {
    setStep(to);
    return false;
  };
  const back = (to: NewProjectStep) => ({ label: t("back"), onClick: go(to) });
  const none = !patternsFailed && patterns?.length === 0;
  const buttons =
    step === "how" ? [{ label: t("cancel") }]
    : step === "pattern" ? [back("how"), { label: t("next"), primary: true, disabled: !picked, onClick: go("about") }]
    : [...(given ? [{ label: t("cancel") }] : [back(manual || attached ? "how" : "pattern")]), { label: t("create"), primary: true, disabled: (manual && !name.trim()) || !datesOk || reading, onClick: create }];

  return (
    <Modal icon={step === "pattern" ? "grid" : step === "about" ? "info" : "plus"} title={t(step === "pattern" ? "pickPattern" : step === "about" ? "aboutProject" : "newTitle")} help="projects#new-project" wide={step !== "how"} locked={reading} testId="new-project" onClose={onClose} buttons={buttons}>
      <div key={step} className={cx(s.wizard, step === "how" && s.wizardHow)} data-testid={`new-project-${step}`}>
        {step === "how" && (
          <Choices label={t("newTitle")} items={[
            ...(fromDesigns ? [{
              key: "pattern", testId: "new-from-pattern", icon: "grid" as const, title: t("fromPattern"),
              // still coming, or unreadable: the next step waits for them, or says so
              hint: none ? t("noPatterns") : t("fromPatternHint"), disabled: none,
              onClick: startFromDesigns,
            }] : []),
            { key: "file", testId: "new-from-file", icon: "file" as const, title: t("fromFile"), hint: t("fromFileHint"), busy: reading, onClick: () => void fromFile() },
            {
              key: "none", testId: "new-without-pattern", icon: "box" as const, title: t("withoutPattern"), hint: t("withoutPatternHint"),
              onClick: startWithout,
            },
          ]} />
        )}

        {step === "pattern" && (
          <DesignPickView lib={lib} pick={pick} loading={!patterns} failed={patternsFailed} onRetry={onRetryPatterns} picked={picked} onPick={choosePattern} onOpen={openPattern} />
        )}

        {step === "about" && about}
      </div>
    </Modal>
  );
}
