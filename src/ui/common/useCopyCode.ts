"use client";

import { useTranslations } from "next-intl";
import { copyText } from "@/platform/files";
import { showToast } from "./PageToast";

/** A code copied: said in a toast once it is (the clipboard may refuse). */
export function useCopyCode() {
  const tp = useTranslations("projectsPage");
  return (code: string) => void copyText(code).then((ok) => ok && showToast(tp("codeCopied", { code })));
}

/** A list copied (the Ordering view): said once it is. */
export function useCopyText() {
  const t = useTranslations("stash");
  return (text: string) => void copyText(text).then((ok) => ok && showToast(t("listCopied")));
}
