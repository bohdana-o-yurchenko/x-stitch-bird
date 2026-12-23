"use client";

import { useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import { frame } from "../common/pageFrame";
import { NewPatternForm } from "../dialogs/NewPatternDialog";
import { PdfPatternIntro } from "../dialogs/simple/pdfNotices";
import { Button, buttonClass, Menu } from "../kit";
import { useStarts, type StartsVM } from "./useStarts";

/** What a start asks first: a blank pattern's settings, or what a PDF chart is. */
function StartDialog({ go }: { go: StartsVM }) {
  return go.asking === "blank" ? (
    <NewPatternForm inventory={go.inventory} signedIn onCreate={go.create} onPresetSaved={go.presetSaved} onClose={go.close} />
  ) : go.asking === "pdf" ? (
    <PdfPatternIntro onClose={go.close} onPick={go.pickPdf} />
  ) : null;
}

export function NewMenu({ lib }: { lib: Library }) {
  const t = useTranslations("home");
  const go = useStarts(lib);
  return (
    <span data-testid="home-new">
      <StartDialog go={go} />
      <Menu
        className={buttonClass({ variant: "primary" })}
        label={t("new")}
        items={[
          { label: t("newBlank"), onClick: go.blank },
          { label: t("newPicture"), onClick: () => void go.picture() },
          { label: t("newOxs"), onClick: () => void go.oxs() },
          { label: t("newPdf"), onClick: go.pdf },
          "-",
          { label: t("openFile"), hint: t("openFileHint"), onClick: () => void go.file() },
        ]}
      />
    </span>
  );
}

export function NewButtons({ lib }: { lib: Library }) {
  const t = useTranslations("home");
  const go = useStarts(lib);
  return (
    <div className={frame.emptyButtons}>
      <StartDialog go={go} />
      <Button variant="primary" onClick={go.blank}>{t("newBlank")}</Button>
      <Button onClick={() => void go.picture()}>{t("newPicture")}</Button>
      <Button onClick={go.pdf}>{t("newPdf")}</Button>
      <Button variant="ghost" onClick={() => void go.file()}>{t("openFile")}</Button>
    </div>
  );
}
