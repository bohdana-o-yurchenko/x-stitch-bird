"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ORGANIZER } from "@/core/catalog/catalog";
import { asHex, checkOwnColour } from "@/core/catalog/ownColour";
import { useBrandLabel } from "./brandLabel";
import type { ThreadFields } from "./ThreadForm";

const HEX = /^#?[0-9a-f]{6}$/i;

export type ThreadDialogVM = ReturnType<typeof useThreadDialog>;

/** The form's own draft, its checks and the saving. */
export function useThreadDialog({ kind, initial, editing, onSave }: { kind: "thread" | "bead"; initial: ThreadFields; editing: boolean; onSave: (f: ThreadFields) => void | Promise<void> }) {
  const t = useTranslations("threadsPage");
  const f = useTranslations("threadForm");
  const label = useBrandLabel();
  const [v, set] = useState(initial);
  const [hex, setHex] = useState(initial.hex);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => first.current?.focus(), []);

  // the organizer's name is reserved: it's a mode, not a brand to type
  const brandProblem = checkOwnColour({ brand: v.brand }, { reserved: [ORGANIZER, label(ORGANIZER)] });
  const errors = {
    brand: brandProblem === "noBrand" ? f("needBrand") : brandProblem === "reservedBrand" ? f("reservedBrand") : null,
    code: checkOwnColour({ code: v.code }) ? f("needCode") : null,
    hex: HEX.test(hex) ? null : t("needColour"),
  };
  const submit = async () => {
    setTried(true);
    if (errors.brand || errors.code || errors.hex) return;
    setBusy(true);
    await onSave({ brand: v.brand.trim(), code: v.code.trim(), name: v.name.trim(), hex: asHex(hex), series: v.series.trim() });
    setBusy(false);
  };
  const shown = HEX.test(hex) ? asHex(hex) : v.hex;
  const title = editing ? t("editTitle") : t(kind === "bead" ? "newBead" : "newThread");
  const err = (k: keyof typeof errors) => (tried ? errors[k] : null);

  return { t, f, v, set, hex, setHex, busy, first, submit, shown, title, err };
}
