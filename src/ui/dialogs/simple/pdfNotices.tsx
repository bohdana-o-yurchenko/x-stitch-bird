"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { PkReport } from "@/core/formats/pdf/patternKeeper";
import { Modal, ui } from "../../common/widgets";
import { Card, Choices, TextArea } from "../../kit";
import { useDropChoice, usePatternKeeperExport, usePickPdfPattern, useTextFallback } from "./useSimpleDialogs";

/* What is said around PDFs and files that couldn't be saved: the two PDF chart notes, the text to copy, Pattern Keeper's. */

type Close = { onClose: () => void };

/** New ▸ From a PDF chart…: what this is — reading the pattern itself, not a reference to trace — before the PDF is picked. */
export function PdfPatternIntroDialog({ onClose }: Close) {
  const pick = usePickPdfPattern();
  return <PdfPatternIntro onClose={onClose} onPick={pick} />;
}

/** The same, on the patterns page: the PDF picked there. */
export function PdfPatternIntro({ onClose, onPick }: Close & { onPick: () => void }) {
  const t = useTranslations("dialogs");
  const b = (c: ReactNode) => <b>{c}</b>;
  const pick = () => {
    onClose();
    onPick();
    return false as const;
  };
  return (
    <Modal icon="file" title={t("pdfPatternTitle")} help="import#pdf-chart" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("pdfPatternPick"), primary: true, onClick: pick }]}>
      <div data-testid="pdf-pattern-intro">
        <p>{t.rich("pdfPatternWhat", { b })}</p>
        <Card block>
          <p>{t.rich("pdfPatternWhich", { b })}</p>
        </Card>
        <p className={ui.hint}>{t.rich("pdfPatternElse", { b })}</p>
      </div>
    </Modal>
  );
}

/** No pattern could be read from the PDF: the two ways to trace it instead, as rows, as a dropped PDF has them (ED49). */
export function PdfUnreadableDialog({ file, onClose }: Close & { file: File }) {
  const t = useTranslations("dialogs");
  const { go } = useDropChoice(file, onClose);
  return (
    <Modal icon="file" title={t("pdfUnreadableTitle")} help="import#pdf-scan" onClose={onClose} buttons={[{ label: t("cancel") }]}>
      <div data-testid="pdf-unreadable">
        <p>{t("pdfUnreadableWhy", { name: file.name })}</p>
        <Choices label={t("pdfUnreadableTitle")} testId="unreadable-choices" items={[
          { key: "behind", icon: "layers", title: t("putBehind"), hint: t("putBehindHint"), testId: "drop-behind", onClick: go("underlay.open") },
          { key: "reference", icon: "image", title: t("openAsReference"), hint: t("openAsReferenceHint"), testId: "drop-reference", onClick: go("reference.open") },
        ]} />
        <p className={ui.hint}>{t("pdfUnreadableNext")}</p>
      </div>
    </Modal>
  );
}

export function TextFallbackDialog({ ext, text, onClose }: Close & { ext: string; text: string }) {
  const t = useTranslations();
  const { copy } = useTextFallback(text);
  return (
    <Modal icon="file" title={t("dialogs.saveToFileTitle")} onClose={onClose} buttons={[{ label: t("dialogs.copy"), primary: true, onClick: copy }, { label: t("dialogs.close") }]}>
      <p className={ui.hint}>{t("dialogs.copyFallback", { ext })}</p>
      <TextArea readOnly style={{ width: "100%", maxHeight: 200, overflow: "auto", fontFamily: "monospace" }} maxLength={undefined} value={text} onChange={() => {}} />
    </Modal>
  );
}

/** Before a Pattern Keeper PDF: what the app can't track in this pattern, and what the file will hold instead. */
export function PatternKeeperDialog({ issues, onClose }: Close & { issues: PkReport["issues"] }) {
  const t = useTranslations("dialogs");
  const exportPdf = usePatternKeeperExport();
  return (
    <Modal icon="file" title={t("pkTitle")} help="export#pattern-keeper" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("pkExport"), primary: true, onClick: exportPdf }]}>
      <p>{t("pkIntro")}</p>
      <ul data-testid="pk-issues" style={{ margin: "0 0 4px", paddingLeft: 20, lineHeight: 1.6 }}>
        {issues.map((i) => <li key={i.kind}>{t(`pkIssue.${i.kind}`, { count: i.count })}</li>)}
      </ul>
      <p className={ui.hint}>{t("pkTwoCharts")}</p>
    </Modal>
  );
}
