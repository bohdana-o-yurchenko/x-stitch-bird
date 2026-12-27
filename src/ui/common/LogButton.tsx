"use client";

import type { Ref } from "react";
import { useTranslations } from "next-intl";
import { Button, IconButton } from "../kit";
import s from "./logToday.module.css";

/**
 * Opens today's crosses (`LogToday`) from a card in focus: a needle and its words on the laptop (the needle alone in a
 * narrow window), the needle on touch. `main`: the first card's, filled.
 */
export function LogButton({ ref, main, size, open, onClick, testId }: { ref?: Ref<HTMLButtonElement>; main?: boolean; size?: "md" | "lg"; open?: boolean; onClick: () => void; testId?: string }) {
  const t = useTranslations("projectsPage");
  const rest = { ref, onClick, testId, "aria-haspopup": "dialog", "aria-expanded": open } as const;
  if (size === "lg") return <IconButton icon="needle" size="lg" variant={main ? "filled" : "soft"} label={t("logTodayTitle")} {...rest} />;
  return <Button icon="needle" variant={main ? "primary" : "soft"} className={s.open} title={t("logTodayTitle")} aria-label={t("logTodayTitle")} {...rest}><span className={s.words}>{t("logButton")}</span></Button>;
}
