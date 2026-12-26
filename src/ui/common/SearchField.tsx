"use client";

import type { ComponentProps } from "react";
import { useTranslations } from "next-intl";
import { SearchField as KitSearchField } from "../kit";

/** The app's search box: the kit's with its ✕ named. */
export function SearchField(props: Omit<ComponentProps<typeof KitSearchField>, "clearLabel">) {
  const t = useTranslations("common");
  return <KitSearchField {...props} clearLabel={t("clearField")} />;
}
