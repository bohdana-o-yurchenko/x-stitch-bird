"use client";

import { ListHead } from "../common/ListHead";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { isBuiltInSpecial } from "@/core/specials/specials";
import { SpecialDiagram } from "../common/SpecialDiagram";
import { cx, ui } from "../common/widgets";
import { SpecialEditor } from "../dialogs/key-entry/SpecialEditor";
import { HomeFooter } from "../home/HomeHeader";
import { frame } from "../common/pageFrame";
import { EmptyPanel } from "../threads/EmptyPanel";
import s from "./stitches.module.css";
import { StitchCard } from "./StitchCard";
import { Button, Switch, Tree, treeFilterClass, TreeFilters } from "../kit";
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
              <TreeFilters>
                <Switch className={treeFilterClass()} labelTestId="only-mine" checked={onlyMine} onChange={setOnlyMine} count={mine.filter(used).length}>{tt("onlyMine")}</Switch>
                <Switch className={treeFilterClass()} labelTestId="only-used" checked={onlyUsed} onChange={setOnlyUsed} count={usedCount ?? (onlyUsed ? "…" : "")}>{t("inMyPatterns")}</Switch>
              </TreeFilters>
            }
            nodes={[]}>
            <p className={cx(ui.hint, s.note)}>{user ? t("noteAccount") : t("noteBrowser")}</p>
            <p className={cx(ui.hint, s.note)}>{t("noteOver2")}</p>
          </Tree>

          <section className={listStyles.listSide}>
            <ListHead title={t("allStitches")} help="key#specials" count={shown.length} className={listStyles.listHead}>
              <Button variant="primary" testId="stitch-new" onClick={() => setEditing({})}>＋ {t("drawNew")}</Button>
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
                  <button type="button" className={cx(s.tile, current?.id === d.id && s.on)} aria-pressed={current?.id === d.id} data-testid="stitch-card" data-special={d.id} onClick={() => pick(d)}>
                    <span className={s.tileChart}><SpecialDiagram w={d.w} h={d.h} lines={d.lines} room={132} maxCell={56} numbers={false} /></span>
                    <b className={s.tileName}>
                      <span className={s.tileNameText} title={name(d)}>{name(d)}</span>
                      {!isBuiltInSpecial(d.id) && <span className={listStyles.mine} title={t("yours")} aria-label={t("yours")} data-testid="own-mark" />}
                    </b>
                    <span className={s.tileInfo}>{t("info", { w: d.w, h: d.h, n: d.lines.length })}</span>
                  </button>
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
      <HomeFooter />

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
