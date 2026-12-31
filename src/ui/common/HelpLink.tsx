"use client";

import { useLocale, useTranslations } from "next-intl";
import { helpHref } from "../help/help";
import { useFormFactor } from "../hooks/useFormFactor";
import { cx, Icon } from "../kit";
import s from "./helpLink.module.css";

/**
 * A small "?" that opens the help at one question (`to`: "draw#replace-in-selection") in a new tab, so the work stays
 * where it is. Right after a title — the help explains what the place is for and its hidden features. A phone has none:
 * its help is in Я (redesign-style.md).
 */
export function HelpLink({ to, className }: { to: string; className?: string }) {
  const phone = useFormFactor() === "phone";
  const locale = useLocale();
  const t = useTranslations("help");
  if (phone) return null;
  return (
    <a
      href={helpHref(locale, to)}
      target="_blank"
      rel="noopener"
      className={cx(s.help, className)}
      title={t("link")}
      aria-label={t("link")}
      data-help={to}
      data-testid="help-link"
      // a "?" inside something clickable (a section's header) opens the help, not that
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <Icon name="help" />
    </a>
  );
}
