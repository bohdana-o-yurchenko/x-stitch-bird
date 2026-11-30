"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import type { SpecialDef } from "@/core/pattern/types";
import { BUILT_IN_SPECIALS, isBuiltInSpecial } from "@/core/specials/specials";
import { createLibrary } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { dropFromLibrary, saveInLibrary, savedLibrary, syncLibrary } from "@/editor/specialsLibrary";
import { EDITOR, Link } from "@/i18n/navigation";
import { AccountMenu } from "../account/AccountButton";
import { authClient } from "../account/authClient";
import { AppBrand } from "../common/AppBrand";
import appBar from "../common/appBar.module.css";
import { SpecialDiagram } from "../common/SpecialDiagram";
import { ConfirmDelete, cx, ui } from "../common/widgets";
import { SpecialEditor } from "../dialogs/key-entry/SpecialEditor";
import { PagesMenu } from "../header/PagesMenu";
import { HomeFooter, HomeHeader } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { PatternRow } from "../threads/ColourPanel";
import panel from "../threads/colourPanel.module.css";
import th from "../threads/threads.module.css";
import { useWide } from "../threads/useWide";
import s from "./stitches.module.css";

/** What the stitch editor is open for: a new one, one's own to change, or a new one starting from another. */
type Editing = { def?: SpecialDef; asNew?: boolean } | null;
type Group = "mine" | "builtIn" | "all";

/**
 * Special stitches (`/stitches`, SPEC §15.62), laid out as Floss and Beads: the groups on the left (your own, built in,
 * all — and only those your patterns use), the stitches as charts in the middle, the one picked in a panel beside them
 * (a sheet on a narrow screen): large, numbered, played; its steps; the patterns that use it. Your own — the
 * account's when signed in, this browser's when not — are drawn, changed, copied and deleted here.
 */
export default function StitchesApp() {
  const t = useTranslations("stitchesPage");
  const ts = useTranslations("specials");
  const lib = useMemo(() => createLibrary(), []);
  const { data: session, isPending } = authClient.useSession();
  const u = session?.user;
  const user = u ? { email: u.email, ...(u.name ? { name: u.name } : {}) } : null;
  const [signInOpen, setSignInOpen] = useState(false);
  const [mine, setMine] = useState<SpecialDef[]>(() => savedLibrary());
  const [group, setGroup] = useState<Group>("all");
  const [onlyUsed, setOnlyUsed] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [uses, setUses] = useState<Map<string, PatternSummary[]> | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<SpecialDef | null>(null);
  const wide = useWide();
  const name = (d: Pick<SpecialDef, "id" | "name">) => (isBuiltInSpecial(d.id) ? ts(d.id) : d.name || ts("own"));

  // signed in: the account's stitches (ones drawn here signed out go up); then which patterns use each
  useEffect(() => {
    if (isPending) return;
    lib.setSignedIn(!!u);
    void syncLibrary().then(setMine);
    void lib.specialUses().then(setUses);
  }, [isPending, u, lib]);
  // drawn in the editor in another tab: shown here too
  useEffect(() => {
    const changed = (e: StorageEvent) => e.key === "stitchwork.mySpecials" && setMine(savedLibrary());
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);

  const all = [...mine, ...BUILT_IN_SPECIALS];
  const inGroup = (d: SpecialDef) => group === "all" || (group === "builtIn") === isBuiltInSpecial(d.id);
  const q = query.trim().toLowerCase();
  // In my patterns: only the stitches saved patterns use — in the list and in the groups' counts alike
  const used = (d: SpecialDef) => !onlyUsed || !!uses?.get(d.id)?.length;
  const shown = all.filter((d) => inGroup(d) && used(d) && (!q || name(d).toLowerCase().includes(q)));
  const usedCount = uses ? all.filter((d) => uses.get(d.id)?.length).length : null;
  const current = all.find((d) => d.id === picked) ?? shown[0] ?? null;
  const panelShown = !!current && (wide || sheetOpen);
  const pick = (d: SpecialDef) => {
    setPicked(d.id);
    setSheetOpen(true);
  };

  const header = user
    ? <HomeHeader section="stitches" user={user} pending={isPending} signInOpen={signInOpen} setSignInOpen={setSignInOpen} beforeSignOut={() => lib.forgetAccountHere()} />
    : (
      <header className={cx(appBar.bar, home.top)}>
        <AppBrand link={false} />
        <Link href={EDITOR} className={cx(ui.btn, ui.ghost, s.toEditor)}>{t("toEditor")}</Link>
        <span className={home.spacer} />
        <PagesMenu />
        {!isPending && <AccountMenu user={null} signInOpen={signInOpen} setSignInOpen={setSignInOpen} />}
      </header>
    );

  // the counts follow the quick filter, as Floss and Beads' brands do
  const groups: [Group, number][] = [["mine", mine.filter(used).length], ["builtIn", BUILT_IN_SPECIALS.filter(used).length], ["all", all.filter(used).length]];
  return (
    <div className={home.page}>
      {header}
      <main className={cx(home.main, th.main)} data-testid="stitches-page">
        <div className={th.layout}>
          <nav className={th.brandList} aria-label={t("groups")} data-testid="stitch-groups">
            <div className={th.quick}>
              <label className={cx(th.switch, th.quickRow)} data-testid="only-used">
                <input type="checkbox" checked={onlyUsed} onChange={(e) => setOnlyUsed(e.target.checked)} />
                <span>{t("inMyPatterns")}</span>
                <small>{usedCount ?? (onlyUsed ? "…" : "")}</small>
              </label>
            </div>
            {/* with the quick filter on, a group with nothing in it goes (the one shown stays) */}
            {groups.filter(([g, n]) => !onlyUsed || n > 0 || group === g).map(([g, n]) => (
              <button key={g} type="button" className={cx(th.brandItem, group === g && th.on)} aria-current={group === g || undefined} data-group={g} onClick={() => setGroup(g)}>
                <span>{t(`group_${g}`)}</span>
                <small>{n}</small>
              </button>
            ))}
            <p className={cx(ui.hint, s.note)}>{user ? t("noteAccount") : t("noteBrowser")}</p>
            <p className={cx(ui.hint, s.note)}>{t("noteOver2")}</p>
          </nav>

          <section className={th.listSide}>
            <div className={cx(home.listHead, th.listHead)}>
              <h2>{t(`group_${group}`)}</h2>
              <span className={th.count}>{shown.length}</span>
              <span className={home.spacer} />
              <button type="button" className={cx(ui.btn, ui.primary)} data-testid="stitch-new" onClick={() => setEditing({})}>＋ {t("drawNew")}</button>
            </div>
            <div className={th.tools}>
              <input className={cx(home.search, th.search)} type="search" placeholder={t("search")} aria-label={t("search")} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setQuery("")} data-testid="stitch-search" />
            </div>
            {group === "mine" && !mine.length && <p className={ui.hint}>{t("noneMine")}</p>}
            {onlyUsed && uses && !shown.length && <p className={ui.hint}>{t("noneUsed")}</p>}
            {onlyUsed && !uses && <p className={ui.hint}>{t("reading")}</p>}
            <ul className={s.grid} data-testid="stitch-list">
              {shown.map((d) => (
                <li key={d.id}>
                  <button type="button" className={cx(s.tile, current?.id === d.id && s.on)} aria-pressed={current?.id === d.id} data-testid="stitch-card" data-special={d.id} onClick={() => pick(d)}>
                    <span className={s.tileChart}><SpecialDiagram w={d.w} h={d.h} lines={d.lines} room={132} maxCell={56} numbers={false} /></span>
                    <b className={s.tileName}>{name(d)}</b>
                    <span className={s.tileInfo}>
                      {t("info", { w: d.w, h: d.h, n: d.lines.length })}
                      {!isBuiltInSpecial(d.id) && <span className={panel.yours}>{t("yours")}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {panelShown && current && (
            <StitchPanel
              key={current.id}
              def={current}
              name={name(current)}
              sheet={!wide}
              uses={uses}
              preview={lib.previewUrl}
              onClose={() => setSheetOpen(false)}
              onEdit={() => setEditing({ def: current })}
              onCopy={() => setEditing({ def: { ...current, name: isBuiltInSpecial(current.id) ? name(current) : t("copyName", { name: name(current) }) }, asNew: true })}
              onDelete={() => setDeleting(current)}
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
          onSave={(d) => {
            const kept = saveInLibrary(d);
            if (!kept) return false;
            setMine(savedLibrary());
            setGroup((g) => (g === "builtIn" ? "mine" : g));
            setPicked(kept.id);
            return true;
          }}
          onClose={() => setEditing(null)}
        />,
        document.body,
      )}
      {deleting && (
        <ConfirmDelete title={t("deleteTitle")} confirm={t("delete")} onClose={() => setDeleting(null)}
          onConfirm={() => {
            setMine(dropFromLibrary(deleting.id));
            setPicked(null);
          }}>
          <p>{t("deleteText", { name: name(deleting) })}</p>
        </ConfirmDelete>
      )}
    </div>
  );
}

/**
 * One special stitch, as the colour panel shows a colour: on a wide screen a column beside the list, narrower a sheet
 * from the bottom. Its chart large and numbered, **Play**, its facts, what can be done with it, its steps, and the
 * patterns that use it (each opens in the editor).
 */
function StitchPanel({ def, name, sheet, uses, preview, onClose, onEdit, onCopy, onDelete }: {
  def: SpecialDef;
  name: string;
  sheet: boolean;
  uses: Map<string, PatternSummary[]> | null;
  preview: (p: PatternSummary) => Promise<string | null>;
  onClose: () => void;
  onEdit: () => void;
  onCopy: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("stitchesPage");
  const ts = useTranslations("specials");
  const builtIn = isBuiltInSpecial(def.id);
  const patterns = uses?.get(def.id) ?? [];
  /** While playing: how many stitches are sewn so far. */
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => {
    if (shown === null) return;
    const done = shown >= def.lines.length, next = setTimeout(() => setShown(done ? null : shown + 1), done ? 900 : 550);
    return () => clearTimeout(next);
  }, [shown, def.lines.length]);
  return (
    <aside className={cx(panel.panel, sheet ? panel.sheet : panel.column)} aria-label={name} data-testid="stitch-view">
      {sheet && <button type="button" className={cx(ui.iconbtn, panel.close)} onClick={onClose} title={t("close")} aria-label={t("close")}>✕</button>}
      <div className={panel.body}>
        <div className={s.chart}>
          <SpecialDiagram w={def.w} h={def.h} lines={shown === null ? def.lines : def.lines.slice(0, shown)} room={300} maxCell={120} />
          <button type="button" className={cx(ui.btn, ui.sm, s.play)} data-testid="stitch-play" onClick={() => setShown(0)}>▶ {ts("play")}</button>
        </div>
        <div className={panel.head}>
          <h2>
            {name}
            {!builtIn && <span className={panel.yours}>{t("yours")}</span>}
          </h2>
          <p className={panel.facts}><span>{t("info", { w: def.w, h: def.h, n: def.lines.length })} · {t("over2")}</span></p>
        </div>
        <div className={panel.actions}>
          {builtIn ? (
            <button type="button" className={cx(ui.btn, ui.sm)} onClick={onCopy}>{t("makeOwn")}</button>
          ) : (
            <>
              <button type="button" className={cx(ui.btn, ui.sm)} onClick={onEdit}>{t("change")}</button>
              <button type="button" className={cx(ui.btn, ui.sm)} onClick={onCopy}>{t("copy")}</button>
              <button type="button" className={cx(ui.btn, ui.sm, ui.ghost, panel.delete)} onClick={onDelete}>{t("delete")}</button>
            </>
          )}
        </div>
        <section className={panel.section} data-testid="stitch-steps">
          <h3>{t("order")}</h3>
          <p className={ui.hint}>{t("legend")}</p>
          <ol className={s.steps}>
            {def.lines.map((_, i) => <li key={i}>{ts("stitchN", { up: 2 * i + 1, down: 2 * i + 2 })}</li>)}
          </ol>
        </section>
        <section className={panel.section} data-testid="stitch-patterns">
          <h3>{t("inPatterns")}</h3>
          {!uses ? (
            <p className={ui.hint}>{t("reading")}</p>
          ) : !patterns.length ? (
            <p className={ui.hint}>{t("notInPatterns")}</p>
          ) : (
            <ul className={panel.patterns}>
              {patterns.map((p) => <PatternRow key={p.id} p={p} preview={preview} />)}
            </ul>
          )}
        </section>
      </div>
    </aside>
  );
}
