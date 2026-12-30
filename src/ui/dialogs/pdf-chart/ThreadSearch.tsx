"use client";

import { useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import { CODE, NAME } from "@/core/text/limits";
import { SearchField } from "../../common/SearchField";
import { ui } from "../../common/widgets";
import { useWindowed } from "../../hooks/useWindowed";
import { Button, Chip, Field, PickList, Swatch, TextField } from "../../kit";
import { useThreadSearch, type ThreadSearchProps } from "./useThreadSearch";
import s from "./threadSearch.module.css";

const label = (e: ColorEntry) => `${e.brand} ${e.code}`;

/** The catalogue's rows, only those in view drawn: a brand has hundreds. */
function Results({ name, items, onPick }: { name: string; items: readonly ColorEntry[]; onPick: (e: ColorEntry) => void }) {
  const t = useTranslations("threadsPage");
  const list = useRef<HTMLDivElement>(null);
  const ids = useMemo(() => items.map((e) => e.id), [items]);
  const { from, to, padding } = useWindowed(list, ids, "threads");
  return (
    <PickList className={s.results} label={name} list={{ ref: list, style: padding }} onPick={(id) => onPick(items.find((e) => e.id === id)!)} none={t("noMatch")}
      rows={items.slice(from, to).map((e) => ({ id: e.id, code: label(e), title: e.name, sample: <Swatch hex={e.hex} round={e.kind === "bead"} /> }))} />
  );
}

/**
 * Threads or beads to choose from: a brand's catalogue, searched by number or name — or, for floss that is in no brand
 * here, a colour of the numbered organizer: a number and an approximate colour (SPEC §15.52). Either / or: where the
 * other rows use brands there's no organizer, where they use the organizer there are no brands (`others`).
 */
export function ThreadSearch(props: ThreadSearchProps) {
  const t = useTranslations("pdfChart");
  const v = useThreadSearch(props);
  return (
    <div className={s.search} data-testid="pdf-chart-search">
      {v.kinds.length > 1 && (
        <div className={s.tabs}>
          {v.kinds.map((k) => <Chip key={k} pressed={k === v.kind} onClick={() => v.setKind(k)}>{t(k)}</Chip>)}
        </div>
      )}
      <div className={s.tabs}>
        {v.brands.map((b) => (
          <Chip key={b} pressed={!v.own && b === v.brand} onClick={() => v.setBrand(b)}>{b}</Chip>
        ))}
        {v.organizer && <Chip pressed={v.own} testId="pdf-chart-palette-tab" onClick={v.showOwn}>{t("palette")}</Chip>}
      </div>
      {v.own && (
        <form
          className={s.palette}
          data-testid="pdf-chart-palette"
          onSubmit={(e) => {
            e.preventDefault();
            v.pickOwn();
          }}
        >
          <p className={ui.hint}>{t("paletteHint")}</p>
          <div className={s.paletteRow}>
            <Field label={t("paletteNumber")} className={s.number}><TextField autoFocus required maxLength={CODE} value={v.code} onChange={v.setCode} /></Field>
            <Field label={t("paletteColour")}><input type="color" className={s.colour} value={v.hex} onChange={(e) => v.setHex(e.target.value.toUpperCase())} /></Field>
            <Button type="submit" variant="primary" className={s.use}>{t("paletteUse")}</Button>
          </div>
        </form>
      )}
      {!v.own && <SearchField autoFocus maxLength={NAME} label={t("searchPlaceholder")} placeholder={t("searchPlaceholder")} value={v.query} onChange={v.setQuery} onKeyDown={(e) => e.key === "Enter" && v.pickTop()} />}
      {!v.own && v.closest && (
        <button type="button" className={s.closest} onClick={() => v.pick(v.closest!)}>
          <span className={s.closestSays}>{t("closest")} <Swatch size="sm" hex={v.near!} /></span>
          <span className={s.closestRow}><Swatch size="sm" hex={v.closest.hex} /> <b>{label(v.closest)}</b> {v.closest.name}</span>
        </button>
      )}
      {!v.own && <Results name={v.brand} items={v.shown} onPick={v.pick} />}
    </div>
  );
}
