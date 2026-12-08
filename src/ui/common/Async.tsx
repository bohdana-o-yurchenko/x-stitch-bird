"use client";

import type { ComponentProps } from "react";
import { useTranslations } from "next-intl";
import { AsyncView } from "../kit";

/**
 * Something loaded, the app's way (B65): the kit's AsyncView with its words — `errorTitle` says what couldn't be read,
 * "Try again" calls `onRetry`.
 */
export function Async<T>(props: Omit<ComponentProps<typeof AsyncView<T>>, "retryLabel">) {
  const t = useTranslations("common");
  return <AsyncView<T> {...props} retryLabel={t("tryAgain")} />;
}
