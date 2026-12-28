"use client";

import { useTranslations } from "next-intl";
import { Button } from "../kit";

/**
 * Copy and CSV of what's to buy (not yet ordered): in the list's bar, or a page's head (Shopping).
 * Always there (disabled while loading or with nothing to buy): the head doesn't move (B65).
 */
export function BuyToolsView({ empty, copied, onCopy, onDownload }: { empty: boolean; copied: boolean; onCopy: () => void; onDownload: () => void }) {
  const t = useTranslations("projectsPage");
  return (
    <>
      <Button icon="copy" disabled={empty} onClick={onCopy} testId="buy-copy">{copied ? t("copied") : t("copy")}</Button>
      <Button icon="download" disabled={empty} onClick={onDownload} testId="buy-csv">{t("csv")}</Button>
    </>
  );
}
