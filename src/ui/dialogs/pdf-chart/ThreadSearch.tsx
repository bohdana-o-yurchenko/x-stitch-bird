"use client";

import { useMemo, useRef } from "react";
import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import { CODE, NAME } from "@/core/text/limits";
import { ui } from "../../common/widgets";
import { useWindowed } from "../../hooks/useWindowed";
import { Button, Chip, PickList, Swatch, TextField } from "../../kit";
import { useThreadSearch, type ThreadSearchProps } from "./useThreadSearch";
import s from "./threadSearch.module.css";

const label = (e: ColorEntry) => `${e.brand} ${e.code}`;

/** The catalogue's rows, only those in view drawn: a brand has hundreds. */
function Results({ name, items, onPick }: { name: string; items: readonly ColorEntry[]; onPick: (e: ColorEntry) => void }) {
  const list = useRef<HTMLDivElement>(null);
  const ids = useMemo(() => items.map((e) => e.id), [items]);
  const { from, to, padding } = useWindowed(list, ids, "threads");
  return (
    <PickList className={s.results} label={name} list={{ ref: list, style: padding }} onPick={(id) => onPick(items.find((e) => e.id === id)!)}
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
      <div className={s.tabs}>
        {v.kinds.length > 1 && v.kinds.map((k) => (
          <Chip key={k} pressed={k === v.kind} onClick={() => v.setKind(k)}>{t(k)}</Chip>
        ))}
        {v.kinds.length > 1 && <span className={s.sep} />}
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
            <label>{t("paletteNumber")}<TextField autoFocus required maxLength={CODE} value={v.code} onChange={v.setCode} /></label>
            <label>{t("paletteColour")}<input type="color" value={v.hex} onChange={(e) => v.setHex(e.target.value.toUpperCase())} /></label>
            <Button type="submit" variant="primary">{t("paletteUse")}</Button>
          </div>
        </form>
      )}
      {!v.own && <TextField autoFocus maxLength={NAME} placeholder={t("searchPlaceholder")} value={v.query} onChange={v.setQuery} onKeyDown={(e) => e.key === "Enter" && v.pickTop()} aria-label={t("searchPlaceholder")} />}
      {!v.own && v.closest && (
        <button type="button" className={s.closest} onClick={() => v.pick(v.closest!)}>
          <Swatch size="sm" hex={v.near!} /> {t("closest")} <Swatch size="sm" hex={v.closest.hex} /> <b>{label(v.closest)}</b> {v.closest.name}
        </button>
      )}
      {!v.own && <Results name={v.brand} items={v.shown} onPick={v.pick} />}
    </div>
  );
}
