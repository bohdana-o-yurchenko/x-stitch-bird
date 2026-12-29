"use client";

import { useTranslations } from "next-intl";
import { fadedCount } from "@/core/formats/pdfChart/steps";
import { Modal, ui } from "../common/widgets";
import { Check } from "../kit";
import { FadedStep } from "./pdf-chart/FadedStep";
import { GridsStep } from "./pdf-chart/GridsStep";
import { KeyStep, keyModalClass } from "./pdf-chart/KeyStep";
import { usePdfChart, type PdfChartProps } from "./pdf-chart/usePdfChart";

/*
 * Another app's PDF chart, read (SPEC §15.48): the steps settle what the reader couldn't — which grids make up the
 * chart, faded cells, the key — then the pattern opens. Each step only when there's something to settle; with
 * nothing, straight to "Pattern read".
 */

/** The sign of what each step asks about. */
const STEP_SIGN = { grids: "grid", faded: "grid", key: "list", done: "check" } as const;

export function PdfChartDialog(props: PdfChartProps) {
  const { file, content, onClose } = props;
  const t = useTranslations("pdfChart");
  const { step, read, reading, settled, use, setUse, symbols, setSymbols, lines, setLines, fadedEmpty, setFadedEmpty, next, back: goBack, open, canGoBack, colours } = usePdfChart(props);

  const back = canGoBack ? [{ label: t("back"), onClick: () => (goBack(), false as const) }] : [];
  const buttons =
    step === "done"
      ? [...back, { label: t("cancel") }, { label: t("open"), primary: true, disabled: reading, onClick: () => (open(), false as const) }]
      : [...back, { label: t("cancel") }, { label: t("next"), primary: true, disabled: reading || (step === "key" ? !settled : !read.symbols.length), onClick: () => (next(), false as const) }];

  return (
    <Modal wide={step === "grids"} max={step === "key"} className={step === "key" ? keyModalClass : undefined} icon={STEP_SIGN[step]} title={t(`title_${step}`)} help={step === "key" ? "import#pdf-key" : "import#pdf-chart"} onClose={onClose} buttons={buttons}>
      <div data-testid={`pdf-chart-${step}`}>
        {step === "grids" && <GridsStep file={file} content={content} read={read} use={use} setUse={setUse} />}
        {step === "faded" && <FadedStep count={fadedCount(read)} fadedEmpty={fadedEmpty} setFadedEmpty={setFadedEmpty} />}
        {step === "key" && <KeyStep file={file} content={content} read={read} symbols={symbols} setSymbols={setSymbols} lines={lines} setLines={setLines} fadedEmpty={fadedEmpty} />}
        {step === "done" && (
          <>
            <p data-testid="pdf-chart-summary">{t("done", { name: read.name, w: read.w, h: read.h, colours, lines: read.lines.length })}</p>
            {read.issues.partials > 0 && <p className={ui.hint}>{t("partialsLeft", { count: read.issues.partials })}</p>}
            {/* always: the pattern is checked against its PDF (SPEC §15.48) — shown so it's known, not a choice */}
            <Check onChange={() => {}} checked disabled readOnly testId="pdf-chart-keep">
              <span>
                {t("keepReference")}
                <small className={ui.hint}>{t("keepReferenceHint")}</small>
              </span>
            </Check>
          </>
        )}
      </div>
    </Modal>
  );
}
