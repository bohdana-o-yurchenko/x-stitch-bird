"use client";

import type { ComponentProps } from "react";
import { useLocale, useTranslations } from "next-intl";
import { DateField as KitDateField } from "../kit";

/** A day to pick, the app's way (B66): the kit's DateField with the page's language and its words. */
export function DateField(props: Omit<ComponentProps<typeof KitDateField>, "locale" | "texts" | "placeholder"> & { placeholder?: string }) {
  const t = useTranslations("common");
  const locale = useLocale();
  return (
    <KitDateField
      placeholder={t("pickDate")}
      {...props}
      locale={locale}
      texts={{ prev: t("prevMonth"), next: t("nextMonth"), today: t("today"), choose: t("chooseDate") }}
    />
  );
}
