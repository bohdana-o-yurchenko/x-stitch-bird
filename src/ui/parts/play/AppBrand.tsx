"use client";

import { AppBrand } from "../../common/AppBrand";
import { choice, definePlay, flag, text } from "./play";

export const AppBrandPlay = definePlay({
  knobs: { role: text("вишивальниця"), sign: flag(), link: flag(true), under: choice<"none" | "760" | "1040">({ none: 1, "760": 1, "1040": 1 }, "none"), title: text() },
  draw: ({ role, under, title, ...v }) => (
    <AppBrand {...v} under={under === "none" ? undefined : (Number(under) as 760 | 1040)} title={title || undefined} onClick={(e?: unknown) => (e as { preventDefault?: () => void })?.preventDefault?.()}
      role={role ? <>-<span style={{ color: "var(--accent)" }}>{role}</span></> : undefined} />
  ),
});
