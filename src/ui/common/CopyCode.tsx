"use client";

import { useTranslations } from "next-intl";
import { cx, Icon } from "../kit";
import { useCopyCode } from "./useCopyCode";
import s from "./copyCode.module.css";

/**
 * A code that copies itself when pressed, and says so in a toast. `sign`: the ⧉ after it, on its last word's line — in a row
 * (`row`) it shows on the row under the pointer, on touch always; a panel's title (`title`) has it at all times. None: a
 * colour's number, an article.
 */
export function CopyCode({ text, show = text, sign, past, say }: { text: string; show?: string; sign?: "row" | "title"; /** Something stands right after it: the ⧉ comes after that. */ past?: boolean; /** Its hint, else "Copy ‹text›". */ say?: string }) {
  const t = useTranslations("projectsPage");
  const copy = useCopyCode();
  const at = show.lastIndexOf(" ") + 1;
  return (
    <button type="button" className={cx(s.copy, sign && s[sign], past && s.past)} title={say ?? t("copyCode", { code: text })} onClick={() => copy(text)} data-testid="copy-code">
      {sign ? <span>{show.slice(0, at)}<span className={s.last}>{show.slice(at)}<Icon name="copy" size={sign === "title" ? "md" : "sm"} /></span></span> : show}
    </button>
  );
}
