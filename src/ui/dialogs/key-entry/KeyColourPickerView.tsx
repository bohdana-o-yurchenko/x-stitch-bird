"use client";

import { useTranslations } from "next-intl";
import { DMC_STRANDED, dmcLabel } from "@/core/catalog/catalog";
import { ORGANIZER } from "@/core/pattern/brands";
import { NAME } from "@/core/text/limits";
import { Swatch, cx, ui } from "../../common/widgets";
import { Button, controlClass, Select, Tabs } from "../../kit";
import { useBrandLabel } from "../../threads/brandLabel";
import { ThreadForm } from "../../threads/ThreadForm";
import type { KeyColourPickerVM } from "./useKeyColourPicker";
import s from "./keyEntry.module.css";

/** The key form's colour picker as it looks: brand tabs, the search line, the form for one's own, the list. */
export function KeyColourPickerView({ kind, selected, single, brand, brands, inOrganizer, otherBrands, items, list, query, setQuery, sort, toggleSort, series, setSeries, seriesList, builtIn, showBrand, addBrand, removeBrand, naming, setNaming, pick, pickTop, toggleAdd, editOwn, copy, form, height, autoFocus }: KeyColourPickerVM & { height: number; autoFocus?: boolean }) {
  const t = useTranslations("picker");
  const label = useBrandLabel();
  return (
    <div className={s.picker}>
      {!single && (
        <Tabs look="chip" testId="brand-tabs" label={t(kind === "bead" ? "beadBrands" : "brands")} value={brand} onChange={showBrand}
          options={brands.map(({ brand: b, removable }) => {
            const name = removable ? t("removeBrand", { brand: b }) : t("brandInUse", { brand: b });
            return {
              value: b,
              label: label(b),
              extra: brands.length > 1 && <button type="button" disabled={!removable} title={name} aria-label={name} onClick={() => removeBrand(b)}>×</button>,
            };
          })}>
          {naming ? (
            <input
              className={cx(controlClass(), s.brandName)}
              maxLength={NAME}
              autoFocus
              placeholder={t("newBrandName")}
              aria-label={t("newBrandName")}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addBrand(e.currentTarget.value);
                } else if (e.key === "Escape") {
                  e.stopPropagation();
                  setNaming(false);
                }
              }}
              onBlur={(e) => (e.currentTarget.value.trim() ? addBrand(e.currentTarget.value) : setNaming(false))}
            />
          ) : (
            <Select className={s.addBrand} label={t("addBrand")} value="" onChange={(v) => (v === "\u0000new" ? setNaming(true) : addBrand(v))}>
              <option value="">{t("addBrand")}</option>
              {otherBrands.map((b) => <option key={b} value={b}>{label(b)}</option>)}
              <option value={"\u0000new"}>{t("newBrand")}</option>
            </Select>
          )}
        </Tabs>
      )}
      <div className={ui.row}>
        <input className={cx(controlClass(), s.search)} maxLength={NAME} autoFocus={autoFocus} placeholder={inOrganizer ? t("searchNumber") : kind === "bead" && brand === "Mill Hill" ? t("searchBead") : t("searchIn", { brand: label(brand) })} value={query} onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && pickTop()) e.preventDefault();
          }} />
        {seriesList.length > 0 && (
          <Select label={t(brand === "Preciosa" ? "allFinishes" : "allSeries")} value={series ?? "all"} onChange={(v) => setSeries(v === "all" ? null : v)} style={{ maxWidth: 160 }}>
            <option value="all">{t(brand === "Preciosa" ? "allFinishes" : "allSeries")}</option>
            {seriesList.map(([name, count]) => <option key={name} value={name}>{t("series", { name, count })}</option>)}
          </Select>
        )}
        {kind === "thread" && (
          <Button size="sm" onClick={toggleSort}>{sort === "num" ? t("byNumber") : t("byColour")}</Button>
        )}
        <Button size="sm" title={inOrganizer ? t("addNumber") : kind === "bead" ? t("customBead") : t("customThread")} aria-label={inOrganizer ? t("addNumber") : kind === "bead" ? t("customBead") : t("customThread")} aria-pressed={form.mode === "add"} onClick={toggleAdd}>+</Button>
      </div>
      {form.mode !== "closed" && (
        <div data-guide="own-colour">
          <ThreadForm
            key={form.key}
            kind={kind}
            brands={form.brands}
            seriesOf={form.seriesOf}
            fixedBrand={form.fixedBrand}
            check={form.check}
            initial={form.initial}
            saveLabel={form.mode === "edit" ? t("save") : t("add")}
            onSave={form.save}
            onCancel={form.close}
          />
        </div>
      )}
      <div ref={list} className={s.rows} style={{ height }} role="listbox">
        {items.map((e) => (
          <div key={e.id} role="option" aria-selected={e.id === selected} data-on={e.id === selected} data-id={e.id} className={cx(s.item, e.id === selected && s.on)} onClick={() => pick(e.id)}>
            <Swatch entry={e} />
            <span className={s.code}>{e.code}</span>
            <span className={s.name}>
              {e.name}
              {e.dmc && e.brand !== "DMC" && <span style={{ opacity: 0.7 }}>{t("dmcEquivalent", { code: dmcLabel(e.dmc) })}</span>}
            </span>
            {e.series && e.series !== "Custom" && e.series !== e.name && e.series !== DMC_STRANDED ? <span className={s.tag}>{e.series}</span> : e.id.startsWith("custom:") && e.brand !== ORGANIZER && <span className={s.tag}>{t("yours")}</span>}
            {e.id.startsWith("custom:") && (
              <button
                type="button"
                className={s.editCustom}
                title={t("editCustom", { code: e.code })}
                aria-label={t("editCustom", { code: e.code })}
                onClick={(ev) => {
                  ev.stopPropagation();
                  editOwn(e.id);
                }}
              >
                ✎
              </button>
            )}
            <button
              type="button"
              className={s.editCustom}
              title={t("copyCustom", { code: e.code })}
              aria-label={t("copyCustom", { code: e.code })}
              onClick={(ev) => {
                ev.stopPropagation();
                copy(e);
              }}
            >
              ⧉
            </button>
          </div>
        ))}
        {!items.length && <p className={ui.hint} style={{ padding: 10 }}>{!query && !builtIn ? (inOrganizer ? t("emptyOrganizer") : t(kind === "bead" ? "emptyBeadBrand" : "emptyBrand", { brand: label(brand) })) : t("nothing")}</p>}
      </div>
    </div>
  );
}
