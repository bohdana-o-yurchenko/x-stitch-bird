"use client";

import { useTranslations } from "next-intl";
import { Icon } from "../kit";
import s from "./noteSign.module.css";

/** A colour or a fabric has a note of one's own: a sign in its row, the whole note when it is pointed at (`Tooltips`); on touch it is read where the thing is opened. */
export function NoteSign({ text, testId }: { text: string; testId?: string }) {
  const t = useTranslations("stash");
  return <span className={s.sign} role="img" aria-label={t("noteSaid", { note: text })} title={text} data-testid={testId}><Icon name="note" size="sm" /></span>;
}
