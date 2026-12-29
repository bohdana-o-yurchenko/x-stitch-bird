"use client";

import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useTranslations } from "next-intl";
import { BrandField } from "../../common/BrandField";
import { NAME } from "@/core/text/limits";
import { useBrandLabel } from "../../threads/brandLabel";
import s from "./keyForm.module.css";
import { Button, Moving, Popover, Tree, useDevice, cx, type TreeNode } from "../../kit";

/** A brand of the design: how many colours it has, its series with theirs (none: it hasn't several), whether the key uses it. */
export interface DesignBrand {
  brand: string;
  count: number;
  series: readonly (readonly [string, number])[];
  inKey: boolean;
  removable: boolean;
}

/**
 * The brand and the series, one control beside the search: a press opens the design's brands as on Floss and Beads, the open
 * one's series under it. A brand takes all of it and unfolds (pressed again: its series is off), a series closes the list. A
 * brand the key doesn't use can be taken out, another added from the list or typed new (SPEC §15.31). `only`: the design
 * has one brand, so its series alone.
 */
export function BrandMenu({ row, brand, series, only, brands, otherBrands, example, onPick, onAdd, onRemove }: {
  /** The row it stands in: the list is as wide. */
  row: RefObject<HTMLElement | null>;
  brand: string;
  series: string | null;
  only?: boolean;
  /** A brand to type, as an example. */
  example: string;
  brands: readonly DesignBrand[];
  otherBrands: readonly string[];
  onPick: (brand: string, series: string | null) => void;
  onAdd: (brand: string) => void;
  onRemove: (brand: string) => void;
}) {
  const t = useTranslations("picker");
  const label = useBrandLabel();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const size = useDevice() === "laptop" ? "md" : "lg";
  const close = () => {
    setOpen(false);
    setTyped("");
  };
  const add = (b: string) => {
    if (!b.trim()) return;
    close();
    onAdd(b);
  };
  const pick = (b: string, x: string | null, done: boolean) => {
    if (done) close();
    onPick(b, x);
  };
  const all = t(brand === "Preciosa" ? "allFinishes" : "allSeries");
  const says = only ? (series ?? all) : series ? `${label(brand)} · ${series}` : label(brand);
  const branches = (b: DesignBrand): TreeNode[] => b.series.map(([x, count]) => ({ key: x, label: x, count, current: b.brand === brand && series === x, onSelect: () => pick(b.brand, x, true), data: { "data-series": x } }));
  const nodes: TreeNode[] = only
    ? brands.filter((b) => b.brand === brand).flatMap((b) => [{ key: "", label: all, count: b.count, current: !series, onSelect: () => pick(brand, null, true) }, ...branches(b)])
    : brands.map((b) => ({
        key: b.brand,
        label: label(b.brand),
        note: b.inKey ? t("inKey") : undefined,
        count: b.count,
        current: b.brand === brand && !series,
        open: b.brand === brand,
        onSelect: () => pick(b.brand, null, !b.series.length),
        branches: branches(b),
        branchesLabel: label(b.brand),
        drop: b.removable ? { label: t("removeBrand", { brand: b.brand }), onClick: () => onRemove(b.brand) } : undefined,
        data: { "data-brand": b.brand },
      }));
  return (
    <>
      <Button ref={button} variant="field" size="sm" caret testId="brand-button" className={cx(s.brandButton, only && s.seriesButton)} aria-expanded={open} title={says} aria-label={`${t("brand")}: ${says}`} onClick={() => setOpen(!open)}>
        <span>{says}</span>
      </Button>
      <Popover anchor={button} under={row} open={open} onClose={close} label={only ? all : t("brand")} testId="brand-menu" className={s.brandPop} data={{ "data-no-shortcuts": true }}>
        <List>
          {!only && <p className={s.popNote}>{t("inDesign")}</p>}
          <Moving by={brands.map((b) => b.brand).join("\n")}>
            <Tree menu size={size} label={only ? all : t("inDesign")} nodes={nodes} />
          </Moving>
        </List>
        {!only && (
          <div className={s.brandAdd}>
            <span className={s.popNote}>{t("addBrandTitle")}</span>
            <BrandField label={t("addBrandTitle")} placeholder={example} value={typed} onChange={setTyped} onPick={add} brands={otherBrands} maxLength={NAME}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                add(typed);
              }} />
          </div>
        )}
      </Popover>
    </>
  );
}

/** Opened at the one chosen, the arrows go on from it. */
function List({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current!, on = el.querySelector<HTMLElement>("[aria-current]");
    if (!on) return;
    const y = on.getBoundingClientRect().bottom - el.getBoundingClientRect().top;
    if (y > el.clientHeight - 24) el.scrollTop = y - el.clientHeight / 2;
    on.focus({ preventScroll: true });
  }, []);
  return <div ref={box} className={s.brandList} data-testid="brand-list">{children}</div>;
}
