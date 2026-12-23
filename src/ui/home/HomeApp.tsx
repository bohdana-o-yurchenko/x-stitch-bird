"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { AttachedPhoto, Library } from "@/editor/library";
import type { PatternDetails } from "@/core/pattern/stats";
import type { PatternSummary } from "@/editor/types";
import { EDITOR, useRouter } from "@/i18n/navigation";
import { Async } from "../common/Async";
import { ListRow } from "../common/ListRow";
import { showToast } from "../common/PageToast";
import { ensureRoom } from "../common/RoomDialog";
import { useRole } from "../account/useRole";
import { Modal, ui, type MenuItem } from "../common/widgets";
import { NewPatternForm } from "../dialogs/NewPatternDialog";
import { PdfPatternIntro } from "../dialogs/simple/pdfNotices";
import { Tile, usePreview } from "../common/Tiles";
import { frame } from "../common/pageFrame";
import s from "./home.module.css";
import { Button, buttonClass, controlClass, fieldClass, iconButtonClass, Menu, Preview, RowsSkeleton, formatAgo, formatNumber } from "../kit";
import { NAME } from "@/core/text/limits";
import { mb } from "@/core/text/bytes";
import { HomeView } from "./HomeView";
import { useHomePage } from "./useHomePage";
import { useStarts, type StartsVM } from "./useStarts";

/**
 * The main page (SPEC §15.26, §15.37), signed in only (§15.39): the logo leads here from the editor. At the top, the
 * pattern last worked on — Continue, with its figures and the same actions as every pattern; below, every pattern of
 * the account (and of this browser) as a gallery or a list, with New ▾, and search and sorting once there are many.
 */
export default function HomeApp() {
  const vm = useHomePage();
  const { lib, currentItem, actions } = vm;
  // signed out there is only the editor (SPEC §15.39); until the one to continue is known, nothing (it comes first)
  if (!vm.allowed || vm.current === undefined) return null;
  return (
    <HomeView
      {...vm}
      currentFacts={currentItem && <PatternLine p={currentItem} lib={lib} />}
      currentMenu={currentItem && <PatternMenu p={currentItem} onlyHere={actions.signedIn && currentItem.where === "browser"} isCurrent {...actions} />}
      emptyActions={<NewButtons lib={lib} />}
      newMenu={<NewMenu lib={lib} />}
      card={(p) => <PatternCard key={p.id} p={p} onlyHere={p.where === "browser"} {...actions} />}
      row={(p) => <PatternRow key={p.id} p={p} onlyHere={p.where === "browser"} {...actions} />}
    />
  );
}

/** "2 hours ago", in the page's language. */
function useAgo(time: number): string {
  const locale = useLocale();
  // "now" as the page was opened: a time shown doesn't change under the reader
  const [now] = useState(Date.now);
  return formatAgo(time, now, locale);
}

/** What a start asks first: a blank pattern's settings, or what a PDF chart is. */
function StartDialog({ go }: { go: StartsVM }) {
  return go.asking === "blank" ? (
    <NewPatternForm inventory={go.inventory} signedIn onCreate={go.create} onPresetSaved={go.presetSaved} onClose={go.close} />
  ) : go.asking === "pdf" ? (
    <PdfPatternIntro onClose={go.close} onPick={go.pickPdf} />
  ) : null;
}

function NewMenu({ lib }: { lib: Library }) {
  const t = useTranslations("home");
  const go = useStarts(lib);
  return (
    <span data-testid="home-new">
      <StartDialog go={go} />
      <Menu
        className={buttonClass({ variant: "primary" })}
        label={t("new")}
        items={[
          { label: t("newBlank"), onClick: go.blank },
          { label: t("newPicture"), onClick: () => void go.picture() },
          { label: t("newOxs"), onClick: () => void go.oxs() },
          { label: t("newPdf"), onClick: go.pdf },
          "-",
          { label: t("openFile"), hint: t("openFileHint"), onClick: () => void go.file() },
        ]}
      />
    </span>
  );
}

function NewButtons({ lib }: { lib: Library }) {
  const t = useTranslations("home");
  const go = useStarts(lib);
  return (
    <div className={frame.emptyButtons}>
      <StartDialog go={go} />
      <Button variant="primary" onClick={go.blank}>{t("newBlank")}</Button>
      <Button onClick={() => void go.picture()}>{t("newPicture")}</Button>
      <Button onClick={go.pdf}>{t("newPdf")}</Button>
      <Button variant="ghost" onClick={() => void go.file()}>{t("openFile")}</Button>
    </div>
  );
}

type Actions = { lib: Library; signedIn: boolean; onChanged: () => void; onNotice: (text: string) => void };
type ItemProps = Actions & { p: PatternSummary; onlyHere: boolean };

const openHref = (p: PatternSummary) => ({ pathname: EDITOR, query: { open: p.id } });

/**
 * Opening a pattern (quick wins QW4): offline, one not on this device isn't opened — the editor would have nothing to
 * show — it's said instead, and the list stays. Online, the link as it is. `e`: the link's click (none: a menu item).
 */
function useOpenPattern(lib: Library) {
  const router = useRouter();
  const t = useTranslations("home");
  return (p: PatternSummary) => (e?: React.MouseEvent<HTMLAnchorElement>) => {
    if (navigator.onLine) {
      if (!e) router.push(openHref(p));
      return;
    }
    e?.preventDefault();
    void lib.openable(p.id).then((ok) => (ok ? router.push(openHref(p)) : showToast(t("notOnDevice"))));
  };
}

/** Its figures (SPEC §15.36), worked out once shown. */
function useDetails(lib: Library, p: PatternSummary) {
  const [d, setD] = useState<PatternDetails | null>(null);
  useEffect(() => {
    let live = true;
    void lib.details(p).then((x) => live && setD(x));
    return () => {
      live = false;
    };
  }, [lib, p]);
  return d;
}

/** What a design is, in one line (SPEC §15.83): its designer, size, colours and crosses, when it was changed. */
function PatternLine({ p, lib }: { p: PatternSummary; lib: Library }) {
  const t = useTranslations("home");
  const locale = useLocale();
  const d = useDetails(lib, p);
  const ago = useAgo(p.updatedAt);
  const n = (v: number) => formatNumber(v, locale);
  return <span className={s.lineFact} data-testid="home-facts">{[p.designer, t("size", { w: p.w, h: p.h }), d && t("factColours", { colours: d.colours, stitches: n(d.stitches) }), t("factEdited", { when: ago })].filter(Boolean).join(" · ")}</span>;
}

/**
 * ⋯ — every action on a saved pattern (SPEC §15.37), the same on the Continue card, in the gallery and the list:
 * open, download its .xbird, rename, duplicate, its photos, keep it in the account, delete.
 */
function PatternMenu({ p, lib, signedIn, onlyHere, isCurrent = false, onChanged, onNotice }: ItemProps & { isCurrent?: boolean }) {
  const stitch = useRole("stitch");
  const t = useTranslations("home");
  const router = useRouter();
  const open = useOpenPattern(lib);
  const [dialog, setDialog] = useState<null | "rename" | "photos" | "delete">(null);
  const download = async () => {
    if (!(await lib.downloadXbird(p))) onNotice(t("downloadFailed"));
  };
  const duplicate = async () => {
    if (signedIn && !(await ensureRoom("pattern"))) return;
    const name = t("copyName", { name: p.name });
    const r = await lib.duplicate(p, name);
    if (!r) return onNotice(t("downloadFailed"));
    onNotice(r.limit ? t("copyNotInAccount", { max: r.limit }) : t("copied", { name }));
    onChanged();
  };
  const keep = async () => {
    const r = await lib.moveToAccount([p.id]);
    if (r.limit) onNotice(t("accountFull", { max: r.limit }));
    onChanged();
  };
  const items: MenuItem[] = [
    ...(isCurrent ? [] : [{ label: t("openIt"), onClick: () => open(p)() }, "-" as const]),
    ...(stitch === "use" ? [{ label: t("startProject"), onClick: () => router.push(`/projects?new=${encodeURIComponent(p.id)}`) }, "-" as const] : []),
    { label: t("download"), onClick: () => void download() },
    { label: t("rename"), onClick: () => setDialog("rename") },
    ...(signedIn ? [{ label: t("duplicate"), onClick: () => void duplicate() }] : []),
    { label: t("photos"), onClick: () => setDialog("photos") },
    ...(onlyHere ? [{ label: t("keepInAccount"), onClick: () => void keep() }] : []),
    ...(signedIn ? ["-" as const, { label: t("delete"), onClick: () => setDialog("delete") }] : []),
  ];
  return (
    <>
      <Menu className={iconButtonClass({ kind: "more" })} title={t("more", { name: p.name })} label="⋯" items={items} />
      {dialog === "rename" && <RenameDialog p={p} lib={lib} onClose={() => setDialog(null)} onDone={onChanged} />}
      {dialog === "photos" && <PhotosDialog p={p} lib={lib} onClose={() => setDialog(null)} onDone={onChanged} />}
      {dialog === "delete" && <DeleteDialog p={p} lib={lib} onClose={() => setDialog(null)} onDone={onChanged} />}
    </>
  );
}

type DialogProps = { p: PatternSummary; lib: Library; onClose: () => void; onDone: () => void };

function RenameDialog({ p, lib, onClose, onDone }: DialogProps) {
  const t = useTranslations("home");
  const td = useTranslations("dialogs");
  const [name, setName] = useState(p.name);
  const save = async () => {
    if (await lib.rename(p, name)) onDone();
  };
  return (
    <Modal title={t("renameTitle")} onClose={onClose} buttons={[{ label: td("cancel") }, { label: t("save"), primary: true, disabled: !name.trim(), onClick: save }]}>
      <label className={fieldClass}>
        {t("renameLabel")}
        <input className={controlClass()} autoFocus maxLength={NAME} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && name.trim() && void save().then(onClose)} data-testid="rename-input" />
      </label>
    </Modal>
  );
}

/** The pattern's photos, each with Remove, and Remove all — to free room in the account (SPEC §15.37). */
function PhotosDialog({ p, lib, onClose, onDone }: DialogProps) {
  const t = useTranslations("home");
  const [list, setList] = useState<AttachedPhoto[] | null>(null);
  useEffect(() => {
    let live = true;
    void lib.photos(p).then((l) => live && setList(l));
    return () => {
      live = false;
    };
  }, [lib, p]);
  // the pictures' object URLs go with the dialog
  useEffect(() => () => list?.forEach((x) => x.url && URL.revokeObjectURL(x.url)), [list]);
  const remove = async (keys: string[]) => {
    await lib.removePhotos(p, keys);
    setList((l) => l?.filter((x) => !keys.includes(x.key)) ?? null);
    onDone();
  };
  const total = (list ?? []).reduce((a, x) => a + x.bytes, 0);
  return (
    <Modal
      title={t("photosTitle", { name: p.name })}
      onClose={onClose}
      buttons={[
        ...(list?.length ? [{ label: t("photosRemoveAll", { mb: mb(total) }), danger: true, onClick: async () => { await remove(list.map((x) => x.key)); return false as const; } }] : []),
        { label: t("ok"), primary: true },
      ]}
    >
      <Async data={list} skeleton={<RowsSkeleton rows={3} thumb={56} height={72} />}
        isEmpty={(l) => !l.length} empty={<p className={ui.hint}>{t("photosNone")}</p>}>
        {(list) => (
        <>
          <p className={ui.hint} style={{ marginTop: 0 }}>{t("photosHint")}</p>
          <ul className={s.photoList} data-testid="photos-list">
            {list.map((x) => (
              <li key={x.key}>
                <Preview className={s.photoThumb} src={x.url} fit="cover" loading={!x.url} />
                <span className={s.photoName}>
                  <b>{x.kind === "underlay" ? t("photoUnderlay") : x.name || t("photoWindow")}</b>
                  <span className={ui.hint}>{mb(x.bytes)} MB</span>
                </span>
                <Button size="sm" onClick={() => void remove([x.key])}>{t("photoRemove")}</Button>
              </li>
            ))}
          </ul>
        </>
        )}
      </Async>
    </Modal>
  );
}

/** Delete, asked first — with a way to keep it as a file to load later (SPEC §15.37). */
function DeleteDialog({ p, lib, onClose, onDone }: DialogProps) {
  const t = useTranslations("home");
  const td = useTranslations("dialogs");
  const remove = async () => {
    const undo = await lib.remove(p.id);
    onDone();
    showToast(t("deletedToast", { name: p.name }), undo ? async () => { const ok = await undo(); onDone(); return ok; } : undefined);
  };
  return (
    <Modal
      title={td("deleteSavedTitle", { name: p.name })}
      onClose={onClose}
      buttons={[
        { label: td("cancel") },
        { label: t("deleteDownload"), onClick: async () => { if (await lib.downloadXbird(p)) await remove(); } },
        { label: td("deleteSaved"), danger: true, onClick: remove },
      ]}
    >
      <p data-testid="confirm-delete">{t.rich("deleteBody", { name: p.name, b: (c) => <b>{c}</b> })}</p>
    </Modal>
  );
}

/** Gallery: the picture, the name, when it was changed. */
function PatternCard(props: ItemProps) {
  const { p, lib, onlyHere } = props;
  const t = useTranslations("home");
  const src = usePreview(lib, p);
  const ago = useAgo(p.updatedAt);
  const open = useOpenPattern(lib);
  return (
    <Tile href={openHref(p)} onOpen={open(p)} src={src} overlay={t("size", { w: p.w, h: p.h })} title={p.name} label={t("open", { name: p.name })} testId="home-pattern"
      sub={onlyHere ? <span className={s.warn}>{t("onlyHereChip")}</span> : ago}
      menu={<PatternMenu {...props} />} />
  );
}

/** List (SPEC §15.37, §15.83): a row as Projects' — the picture, the name, one line of what it is; ⋯. All of it opens it. */
function PatternRow(props: ItemProps) {
  const { p, lib, onlyHere } = props;
  const t = useTranslations("home");
  const src = usePreview(lib, p);
  const open = useOpenPattern(lib);
  return (
    <ListRow href={openHref(p)} onOpen={open(p)} name={p.name} label={t("open", { name: p.name })} src={src} testId="home-pattern"
      facts={<>{onlyHere && <span className={s.warn}>{t("onlyHereChip")}</span>}<PatternLine p={p} lib={lib} /></>}
      actions={<PatternMenu {...props} />} />
  );
}

