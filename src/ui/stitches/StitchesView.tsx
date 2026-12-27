"use client";

import { ListHead } from "../common/ListHead";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { isBuiltInSpecial } from "@/core/specials/specials";
import { SpecialDiagram } from "../common/SpecialDiagram";
import { cx, ui } from "../common/widgets";
import { SpecialEditor } from "../dialogs/key-entry/SpecialEditor";
import { frame } from "../common/pageFrame";
import { EmptyPanel } from "../common/MaterialPanel";
import s from "./stitches.module.css";
import { StitchCard } from "./StitchCard";
import { Button, Tree } from "../kit";
import { MaterialTile } from "../common/MaterialTile";
import { QuickFilters } from "../common/QuickFilters";
import { SearchField } from "../common/SearchField";
import { listStyles } from "../common/materialsStyles";
import type { StitchesVM } from "./useStitchesPage";

export function StitchesView({
  user, wide, mine, onlyMine, setOnlyMine, onlyUsed, setOnlyUsed, query, setQuery, uses, used, usedCount, shown, current, panelShown, pick,
  setSheetOpen, name, remove, editing, setEditing, save, preview,
}: StitchesVM) {
  const t = useTranslations("stitchesPage");
  const tc = useTranslations("common");
  const tt = useTranslations("threadsPage");
  return (
    <div className={frame.page}>
      <main className={cx(frame.main, listStyles.main)} data-testid="stitches-page">
        <div className={listStyles.layout}>
          <Tree className={listStyles.brandList} label={t("groups")} testId="stitch-groups"
            filters={
              <QuickFilters title={tt("quickFilters")} items={[
                { id: "only-mine", label: tt("onlyMine"), on: onlyMine, set: setOnlyMine, count: mine.filter(used).length },
                { id: "only-used", label: t("inMyPatterns"), on: onlyUsed, set: setOnlyUsed, count: usedCount ?? (onlyUsed ? "…" : "") },
              ]} />
            }
            nodes={[]}>
            <p className={cx(ui.hint, s.note)}>{user ? t("noteAccount") : t("noteBrowser")}</p>
            <p className={cx(ui.hint, s.note)}>{t("noteOver2")}</p>
          </Tree>

          <section className={listStyles.listSide}>
            <ListHead title={t("allStitches")} help="key#specials" count={shown.length} className={listStyles.listHead}>
              <Button variant="primary" testId="stitch-new" onClick={() => setEditing({})}>{t("drawNew")}</Button>
            </ListHead>
            <div className={listStyles.tools}>
              <SearchField label={tc("searchFor.stitches")} className={listStyles.search} value={query} onChange={(v) => setQuery(v)} testId="stitch-search" />
            </div>
            {onlyMine && !mine.length && <p className={ui.hint}>{t("noneMine")}</p>}
            {onlyUsed && uses && !shown.length && <p className={ui.hint}>{t("noneUsed")}</p>}
            {onlyUsed && !uses && <p className={ui.hint}>{t("reading")}</p>}
            <ul className={s.grid} data-testid="stitch-list">
              {shown.map((d) => (
                <li key={d.id}>
                  <MaterialTile picture={<SpecialDiagram w={d.w} h={d.h} lines={d.lines} />} code={name(d)} title={t("info", { w: d.w, h: d.h, n: d.lines.length })}
                    tag={isBuiltInSpecial(d.id) ? null : { text: t("yours"), testId: "own-mark" }} on={current?.id === d.id} onPick={() => pick(d)} testId="stitch-card" data={{ "data-special": d.id }} />
                </li>
              ))}
            </ul>
          </section>

          {wide && !current && <EmptyPanel />}
          {panelShown && current && (
            <StitchCard
              key={current.id}
              def={current}
              name={name(current)}
              sheet={!wide}
              uses={uses}
              preview={preview}
              onClose={() => setSheetOpen(false)}
              onEdit={() => setEditing({ def: current })}
              onCopy={() => setEditing({ def: { ...current, name: isBuiltInSpecial(current.id) ? name(current) : t("copyName", { name: name(current) }) }, asNew: true })}
              onDelete={() => remove(current)}
            />
          )}
        </div>
      </main>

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
    </div>
  );
}
