"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { BrandField } from "../../common/BrandField";
import { NAME } from "@/core/text/limits";
import { useBrandLabel } from "../../threads/brandLabel";
import s from "./keyForm.module.css";
import { Button, IconButton, PickList, Popover } from "../../kit";

/**
 * The brand beside the search: a press opens the design's brands — one the key doesn't use can be taken out — and a
 * field to add another, from the list or typed new (SPEC §15.31).
 */
export function BrandMenu({ brand, brands, otherBrands, onPick, onAdd, onRemove }: {
  brand: string;
  brands: readonly { brand: string; inKey: boolean; removable: boolean }[];
  otherBrands: readonly string[];
  onPick: (brand: string) => void;
  onAdd: (brand: string) => void;
  onRemove: (brand: string) => void;
}) {
  const t = useTranslations("picker");
  const label = useBrandLabel();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    setTyped("");
  };
  const add = (b: string) => {
    if (!b.trim()) return;
    close();
    onAdd(b);
  };
  return (
    <>
      <Button ref={button} size="sm" caret testId="brand-button" className={s.brandButton} aria-expanded={open} title={t("brand")} onClick={() => setOpen(!open)}>
        <span className={s.cut}>{label(brand)}</span>
      </Button>
      <Popover anchor={button} open={open} onClose={close} label={t("brand")} testId="brand-menu" className={s.brandPop} data={{ "data-no-shortcuts": true }}>
        <p className={s.popNote}>{t("inDesign")}</p>
        <PickList size="sm" label={t("inDesign")} chosen={brand} onPick={(b) => { onPick(b); close(); }}
          rows={brands.map((b) => ({
            id: b.brand,
            code: label(b.brand),
            sub: b.inKey ? t("inKey") : undefined,
            tools: b.removable ? <IconButton icon="x" size="sm" variant="quiet" label={t("removeBrand", { brand: b.brand })} onClick={() => onRemove(b.brand)} /> : undefined,
          }))} />
        <span className={s.popNote}>{t("addBrandTitle")}</span>
        <BrandField label={t("addBrandTitle")} value={typed} onChange={setTyped} onPick={add} brands={otherBrands} maxLength={NAME}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            add(typed);
          }} />
      </Popover>
    </>
  );
}
