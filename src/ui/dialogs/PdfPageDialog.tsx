"use client";

import { PdfPageView } from "./PdfPageView";
import { usePdfPage, type PdfPageProps } from "./usePdfPage";

/**
 * A PDF of several pages being added (SPEC §15.44): every page as a preview, drawn as it scrolls into view; the one
 * picked is the one to start with — behind the chart its corners are lined up next. The others stay a click away.
 */
export function PdfPageDialog(props: PdfPageProps) {
  return <PdfPageView {...usePdfPage(props)} />;
}
