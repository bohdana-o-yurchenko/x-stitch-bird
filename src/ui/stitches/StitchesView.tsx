"use client";

import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { isBuiltInSpecial } from "@/core/specials/specials";
import { Async } from "../common/Async";
import { ListHead } from "../common/ListHead";
import { EmptyPanel } from "../common/MaterialPanel";
import { MaterialTile } from "../common/MaterialTile";
import { listStyles } from "../common/materialsStyles";
import { FiltersButton } from "../common/FiltersButton";
import { QuickFilters } from "../common/QuickFilters";
import { SearchField } from "../common/SearchField";
import { SpecialDiagram } from "../common/SpecialDiagram";
import { SpecialEditor } from "../dialogs/key-entry/SpecialEditor";
import { Button, Placeholder, Waiting } from "../kit";
import { MaterialsPage, toolPlaces } from "../threads/MaterialsPage";
import { StitchCard } from "./StitchCard";
import type { StitchesVM } from "./useStitchesPage";
import s from "./stitches.module.css";

export function StitchesView({
  user, wide, mine, onlyMine, setOnlyMine, onlyUsed, setOnlyUsed, query, setQuery, uses, usesFailed, retryUses, used, usedCount, shown, current, panelShown, pick,
  setSheetOpen, name, remove, editing, setEditing, save, preview,
}: StitchesVM) {
  const t = useTranslations("stitchesPage");
  const tc = useTranslations("common");
  const tt = useTranslations("threadsPage");
  const reading = onlyUsed && !uses;
  const filters = (
    <div data-testid="stitch-groups">
      <QuickFilters title={tt("quickFilters")} items={[
        { id: "only-mine", label: tt("onlyMine"), on: onlyMine, set: setOnlyMine, count: mine.filter(used).length },
        { id: "only-used", label: t("inMyPatterns"), on: onlyUsed, set: setOnlyUsed, count: usedCount ?? (onlyUsed ? "…" : "") },
      ]} />
      <p className={s.note}>{user ? t("noteAccount") : t("noteBrowser")}</p>
      <p className={s.note}>{t("noteOver2")}</p>
    </div>
  );
  // why nothing is listed: none of one's own, none used, or nothing found
  const none = onlyMine && !mine.length ? t("noneMine") : onlyUsed && !usedCount ? t("noneUsed") : null;
  const chosen = [onlyMine && tt("onlyMine"), onlyUsed && t("inMyPatterns")].filter(Boolean).join(", ");
  const panel = panelShown && current ? (
    <StitchCard
      key={current.id}
      def={current}
      name={name(current)}
      sheet={!wide}
      uses={uses}
      usesFailed={usesFailed}
      onRetryUses={retryUses}
      preview={preview}
      onClose={() => setSheetOpen(false)}
      onEdit={() => setEditing({ def: current })}
      onCopy={() => setEditing({ def: { ...current, name: isBuiltInSpecial(current.id) ? name(current) : t("copyName", { name: name(current) }) }, asNew: true })}
      onDelete={() => remove(current)}
    />
  ) : wide && !current && <EmptyPanel />;
  return (
    <>
      <MaterialsPage filters={filters} label={tt("quickFilters")} panel={panel} testId="stitches-page">
        <ListHead title={t("allStitches")} help="key#specials" count={reading ? null : shown.length} page className={listStyles.listHead}>
          <Button variant="primary" icon="plus" testId="stitch-new" onClick={() => setEditing({})}>{t("drawNew")}</Button>
        </ListHead>
        <div className={toolPlaces.tools}>
          <SearchField label={tc("searchFor.stitches")} className={toolPlaces.search} value={query} onChange={(v) => setQuery(v)} testId="stitch-search" />
          <FiltersButton label={tt("quickFilters")} chosen={chosen || null}>{filters}</FiltersButton>
        </div>
        <div className={listStyles.scroll}>
          {/* In my designs waits for the designs to be read */}
          <Async data={reading ? null : shown} failed={usesFailed} offline onRetry={retryUses} errorTitle={tt("patternsUnread")} size="md" waiting={<Waiting height={616} label={t("reading")} />}
            isEmpty={(l) => !l.length}
            empty={
              <Placeholder art={none ? "empty" : "noMatch"} title={none ?? tt("noMatch")} hint={none ? undefined : tt("noMatchHint")} testId="list-empty">
                {!none && (onlyMine || onlyUsed) && <Button onClick={() => { setQuery(""); setOnlyMine(false); setOnlyUsed(false); }}>{tt("clearFilters")}</Button>}
              </Placeholder>
            }>
            {(list) => (
              <ul className={s.grid} data-testid="stitch-list">
                {list.map((d) => (
                  <li key={d.id}>
                    <MaterialTile picture={<SpecialDiagram w={d.w} h={d.h} lines={d.lines} />} code={name(d)} title={t("info", { w: d.w, h: d.h, n: d.lines.length })}
                      tag={isBuiltInSpecial(d.id) ? null : { text: t("yours"), testId: "own-mark" }} on={current?.id === d.id} onPick={() => pick(d)} testId="stitch-card" data={{ "data-special": d.id }} />
                  </li>
                ))}
              </ul>
            )}
          </Async>
        </div>
      </MaterialsPage>

      {editing && createPortal(
        <SpecialEditor
          initial={editing.def}
          asNew={editing.asNew}
          builtInName={name}
          onSave={save}
          onClose={() => setEditing(null)}
        />,
        document.body,
      )}
    </>
  );
}
