"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { Tabs } from "../kit";
import s from "./appMenu.module.css";

/** Each language in itself, so it can be found whichever one is on. */
const LANGUAGE_NAMES: Record<string, string> = { uk: "Українська", en: "English" };

/** The languages side by side; picking one shows the page in it. `before`: before leaving (the editor saves). */
export function LanguageSwitch({ before, size }: { before?: () => void; size?: "md" | "lg" }) {
  const t = useTranslations("app");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const change = (next: string) => {
    before?.();
    // the rest of the address (the chart to open, the question) goes along
    router.replace(`${pathname}${window.location.search}${window.location.hash}`, { locale: next });
  };
  return (
    <div className={s.line} data-testid="language">
      <span>{t("language")}</span>
      <Tabs label={t("language")} size={size} value={locale} onChange={change} options={routing.locales.map((l) => ({ value: l, label: LANGUAGE_NAMES[l] }))} />
    </div>
  );
}
