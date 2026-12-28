"use client";

import { useTranslations } from "next-intl";
import { DMC_STRANDED, dmcLabel } from "@/core/catalog/catalog";
import { ORGANIZER } from "@/core/pattern/brands";
import { NAME } from "@/core/text/limits";
import { SearchField } from "../../common/SearchField";
import { Button, IconButton, PickList, Select, Swatch } from "../../kit";
import { useBrandLabel } from "../../threads/brandLabel";
import { ThreadForm } from "../../threads/ThreadForm";
import { BrandMenu } from "./BrandMenu";
import type { KeyColourPickerVM } from "./useKeyColourPicker";
import s from "./keyForm.module.css";

/**
 * The key form's colour picker as it looks: the search first, the brand beside it and "+ one's own", then the list.
 * The form for one's own takes the whole of the key form (`data-own-view`, keyForm.module.css).
 */
export function KeyColourPickerView({ kind, selected, single, brand, brands, inOrganizer, otherBrands, items, list, query, setQuery, sort, toggleSort, series, setSeries, seriesList, builtIn, showBrand, addBrand, removeBrand, pick, pickTop, addOwn, editOwn, copy, full, form, autoFocus }: KeyColourPickerVM & { autoFocus?: boolean }) {
  const t = useTranslations("picker"), t2 = useTranslations("threadForm");
  const label = useBrandLabel();
  const bead = kind === "bead";
  // one brand (or the organizer, always alone): only the search, which names it
  const alone = single || inOrganizer;
  const what = inOrganizer ? t("searchNumber") : !bead ? t("searchIn", { brand: label(brand) }) : alone ? t("searchBeadIn", { brand: label(brand) }) : t("searchBead");
  // one's own from here: not with one brand (a copy is how one is made there); a number only comes from here
  const canAdd = !single || inOrganizer;
  const ownName = inOrganizer ? t("addNumber") : t(bead ? "ownBead" : "ownThread");
  const threadForm = form.mode !== "closed" && (
    <div className={s.own} data-guide="own-colour">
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
  );
  if (full) {
    return (
      <div className={s.picker} data-own-view>
        <Button variant="bare" size="sm" icon="back" className={s.back} testId="own-back" onClick={form.close}>{ownName}</Button>
        {threadForm}
      </div>
    );
  }
  return (
    <div className={s.picker}>
      <div className={s.find}>
        <SearchField size="sm" className={s.search} label={what} placeholder={alone ? what : t("search")} title={what} maxLength={NAME} autoFocus={autoFocus} value={query} onChange={setQuery}
          onKeyDown={(e) => {
            if (e.key === "Enter" && pickTop()) e.preventDefault();
          }} />
        {!alone && <BrandMenu example={t2(bead ? "brandBeadExample" : "brandExample")} brand={brand} brands={brands} otherBrands={otherBrands} onPick={showBrand} onAdd={addBrand} onRemove={removeBrand} />}
        {canAdd && (
          <Button size="sm" title={inOrganizer ? t("addNumber") : t(bead ? "customBead" : "customThread")} aria-label={inOrganizer ? t("addNumber") : t(bead ? "customBead" : "customThread")} onClick={addOwn}>
            {t(inOrganizer ? "numberShort" : bead ? "ownBeadShort" : "ownShort")}
          </Button>
        )}
      </div>
      {(seriesList.length > 0 || !bead) && (
        <div className={s.refine}>
          {seriesList.length > 0 && (
            <Select size="sm" className={s.series} label={t(brand === "Preciosa" ? "allFinishes" : "allSeries")} value={series ?? "all"} onChange={(v) => setSeries(v === "all" ? null : v)}>
              <option value="all">{t(brand === "Preciosa" ? "allFinishes" : "allSeries")}</option>
              {seriesList.map(([name, count]) => <option key={name} value={name}>{t("series", { name, count })}</option>)}
            </Select>
          )}
          {!bead && <Button size="sm" onClick={toggleSort}>{sort === "num" ? t("byNumber") : t("byColour")}</Button>}
        </div>
      )}
      {threadForm}
      <div ref={list} className={s.rows}>
        <PickList size="sm" columns label={label(brand)} chosen={selected} onPick={(id) => pick(id)}
          none={!query && !builtIn ? (inOrganizer ? t("emptyOrganizer") : t(bead ? "emptyBeadBrand" : "emptyBrand", { brand: label(brand) })) : (
            <>
              {t("nothing")}
              {canAdd && <Button size="sm" icon="plus" className={s.noneAdd} onClick={addOwn}>{ownName}</Button>}
            </>
          )}
          rows={items.map((e) => {
            const own = e.id.startsWith("custom:");
            return {
              id: e.id, code: e.code, title: e.name + (e.dmc && e.brand !== "DMC" ? t("dmcEquivalent", { code: dmcLabel(e.dmc) }) : ""), sample: <Swatch hex={e.hex} round={e.kind === "bead"} />,
              note: e.series && e.series !== "Custom" && e.series !== e.name && e.series !== DMC_STRANDED ? e.series : own && e.brand !== ORGANIZER ? t("yours") : undefined,
              data: { "data-id": e.id, "data-on": e.id === selected },
              tools: (
                <>
                  {own && <IconButton icon="edit" size="sm" label={t("editCustom", { code: e.code })} onClick={() => editOwn(e.id)} />}
                  <IconButton icon="copy" size="sm" label={t("copyCustom", { code: e.code })} onClick={() => copy(e)} />
                </>
              ),
            };
          })} />
      </div>
    </div>
  );
}
