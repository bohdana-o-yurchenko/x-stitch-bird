"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { PkIssueKind, PkReport } from "@/core/formats/pdf/patternKeeper";
import type { PaletteSlot } from "@/core/pattern/palette";
import { defaultCanvasTheme } from "@/render/theme";
import { KeyIconView } from "../../common/KeyIcon";
import { QUARTER } from "../../common/sampleParts";
import { Modal, ui } from "../../common/widgets";
import { Card, Choices, TextArea } from "../../kit";
import s from "./fileQuestions.module.css";
import { useDropChoice, useFabricColour, usePatternKeeperExport, usePickPdfPattern, useTextFallback } from "./useSimpleDialogs";

/* What is said around PDFs and files that couldn't be saved: the two PDF chart notes, the text to copy, Pattern Keeper's. */

type Close = { onClose: () => void };

/* each kind Pattern Keeper can't track, drawn as the key draws it, in sample colours */
const FLOSS = { hex: "#48688c", ink: "#ffffff", sym: "", n: 2, st: "full", t: "thread" } as const;
const BEAD = { hex: "#ad8b3a", ink: "#ffffff", shape: {} };
const SAMPLES: Record<PkIssueKind, PaletteSlot> = {
  half: { ...FLOSS, hex: "#8ca57a", st: "half" },
  partial: FLOSS,
  blend: { ...FLOSS, hex: "#70401f" },
  combo: { ...FLOSS, t: "combo", bead: BEAD },
  bead: { ...FLOSS, hex: BEAD.hex, t: "bead", bead: BEAD },
  back: { ...FLOSS, hex: "#3a3a34", t: "back" },
  knot: { ...FLOSS, t: "knot" },
};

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
    <Modal icon="file" title={t("dialogs.saveToFileTitle")} onClose={onClose} buttons={[{ label: t("dialogs.close") }, { label: t("dialogs.copy"), primary: true, onClick: copy }]}>
      <p className={ui.hint}>{t("dialogs.copyFallback", { ext })}</p>
      <TextArea readOnly style={{ width: "100%", maxHeight: 200, overflow: "auto", fontFamily: "monospace" }} maxLength={undefined} value={text} onChange={() => {}} />
    </Modal>
  );
}

/** Before a Pattern Keeper PDF: what the app can't track in this pattern, and what the file will hold instead. */
export function PatternKeeperDialog({ issues, onClose }: Close & { issues: PkReport["issues"] }) {
  const t = useTranslations("dialogs");
  const exportPdf = usePatternKeeperExport();
  const fabric = useFabricColour();
  return (
    <Modal icon="file" title={t("pkTitle")} help="export#pattern-keeper" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("pkExport"), primary: true, onClick: exportPdf }]}>
      <p>{t("pkIntro")}</p>
      <Card block>
        <ul className={s.left} data-testid="pk-issues">
          {issues.map((i) => (
            <li key={i.kind}>
              <KeyIconView slot={SAMPLES[i.kind]} part={i.kind === "partial" ? QUARTER : undefined} size={24} view="color" theme={defaultCanvasTheme} fabric={fabric} />
              {t(`pkIssue.${i.kind}`, { count: i.count })}
            </li>
          ))}
        </ul>
      </Card>
      <p className={ui.hint}>{t("pkTwoCharts")}</p>
    </Modal>
  );
}
