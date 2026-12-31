import type { useTranslations } from "next-intl";
import { SOURCE_URL } from "../common/source";
import type { MenuItem } from "../kit";

type T = ReturnType<typeof useTranslations<"fileMenu">>;

/** ☰'s last items, the same on every page: write to us, privacy, the source. `open`: how a page of ours is opened from here. */
export const menuLinks = (t: T, open: (path: string) => void): MenuItem[] => [
  { id: "support", icon: "mail", label: t("support"), hint: t("supportHint"), onClick: () => open("/support") },
  { id: "privacy", icon: "shield", label: t("privacy"), onClick: () => open("/privacy") },
  { id: "source", icon: "code", label: t("source"), aside: "AGPL-3.0", onClick: () => void window.open(SOURCE_URL, "_blank", "noopener") },
];
