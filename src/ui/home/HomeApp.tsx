"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { createLibrary, type AttachedPhoto, type Library } from "@/editor/library";
import type { PatternDetails } from "@/core/pattern/stats";
import type { CustomColor } from "@/core/pattern/types";
import { requestStart, takeHandedBack } from "@/editor/startRequest";
import { PICTURE_ACCEPT } from "@/platform/pictures";
import type { PatternSummary } from "@/editor/types";
import { EDITOR, Link, useRouter } from "@/i18n/navigation";
import { pickFile } from "@/platform/files";
import { Async } from "../common/Async";
import { EmptyState } from "../common/EmptyState";
import { ListHead, listSearchClass, ViewSwitch } from "../common/ListHead";
import { ListRow, listRowsClass } from "../common/ListRow";
import { showToast } from "../common/PageToast";
import { ensurePatternRoomNow, ensureRoom } from "../common/RoomDialog";
import { readUsage } from "../common/usage";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { useRole } from "../account/useRole";
import { Modal, ui, type MenuItem } from "../common/widgets";
import { NewPatternForm } from "../dialogs/NewPatternDialog";
import { PdfPatternIntro } from "../dialogs/simpleDialogs";
import { HomeFooter } from "./HomeHeader";
import { Tile, TopCard, TopCards, usePreview } from "../common/Tiles";
import { useChoice } from "../threads/useChoice";
import s from "./home.module.css";
import { Button, buttonClass, Card, cx, controlClass, fieldClass, iconButtonClass, Menu, Preview, RowsSkeleton, SearchField, Select, TileGridSkeleton } from "../kit";
import { NAME } from "@/core/text/limits";

type Current = NonNullable<Awaited<ReturnType<Library["current"]>>>;

const SORTS = ["recent", "name", "designer"] as const;
type Sort = (typeof SORTS)[number];

/**
 * The main page (SPEC §15.26, §15.37), signed in only (§15.39): the logo leads here from the editor. At the top, the
 * pattern last worked on — Continue, with its figures and the same actions as every pattern; below, every pattern of
 * the account (and of this browser) as a gallery or a list, with New ▾, and search and sorting once there are many.
 */
export default function HomeApp() {
  const t = useTranslations("home");
  const lib = useMemo(() => createLibrary(), []);
  const { session, isPending, allowed } = useSignedInOnly();
  const u = session?.user;
  // the session's person, or until it answers the one here last time: the list doesn't wait for it (B69 M9)
  const signedIn = allowed;
  const [items, setItems] = useState<PatternSummary[] | null>(null);
  /** The one to continue; undefined until known (the page waits for it: its card would push the list down). */
  const [current, setCurrent] = useState<Current | null | undefined>(undefined);
  const [moving, setMoving] = useState<{ done: number; count: number } | null>(null);
  /** The account filled up while moving: how many it holds at most. */
  const [full, setFull] = useState<number | null>(null);
  const tAll = useTranslations();
  // why a new pattern didn't come in (a bad file): said once, on arrival back from the editor — a toast, over the page
  useEffect(() => {
    const back = takeHandedBack();
    if (back) showToast(tAll(back.key, back.values));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [view, setView] = useChoice("patternsView", VIEWS, "gallery");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useChoice<Sort>("patternsSort", SORTS, "recent");
  /** When the page was opened: "edited" for the last pattern while its saved copy isn't listed yet. */
  const [openedAt] = useState(Date.now);

  const [failed, setFailed] = useState(false);
  const refresh = () => {
    // couldn't be listed: said, with Try again — not shown as "no designs"
    void lib.list().then(setItems).catch(() => setFailed(true));
    void lib.current().then(setCurrent, () => setCurrent(null));
    if (u) readUsage(true);
  };
  useEffect(() => {
    if (isPending) return;
    lib.setSignedIn(signedIn);
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lib, isPending, signedIn, u?.id]);
  // the account's list changed behind the page (asked again, or the sync brought news): read again
  useEffect(() => lib.onList(() => void lib.list().then(setItems, () => {})), [lib]);

  const onlyHere = signedIn ? (items ?? []).filter((p) => p.where === "browser") : [];
  const move = async () => {
    setMoving({ done: 0, count: onlyHere.length });
    const r = await lib.moveToAccount(onlyHere.map((p) => p.id), (done) => setMoving({ done, count: onlyHere.length }));
    setFull(r.limit ?? null);
    if (r.tooBig) showToast(t("tooBigToMove", { n: r.tooBig }));
    setMoving(null);
    refresh();
  };

  // signed out there is one pattern, the one to continue (SPEC §15.37); signed in it isn't listed again below
  const others = signedIn ? (items ?? []).filter((p) => p.id !== current?.id) : [];
  const q = query.trim().toLocaleLowerCase();
  const shown = others
    .filter((p) => !q || p.name.toLocaleLowerCase().includes(q) || p.designer?.toLocaleLowerCase().includes(q))
    .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : b.updatedAt - a.updatedAt));
  // (by designer: grouped below, the latest first in each)
  const currentItem: PatternSummary | null = current ? (items?.find((p) => p.id === current.id) ?? { id: current.id, name: current.name, w: current.w, h: current.h, updatedAt: openedAt }) : null;
  const nothing = !!items && !current && !others.length;
  const actions = { lib, signedIn, onChanged: refresh, onNotice: (text: string) => showToast(text) };

  // signed out there is only the editor (SPEC §15.39); until the one to continue is known, nothing (it comes first)
  if (!allowed || current === undefined) return null;
  return (
    <div className={s.page}>

      <main className={s.main}>
        {current && currentItem && (
          // the same card as Projects' in focus (SPEC §15.83)
          <TopCards>
            <TopCard href={EDITOR} src={current.preview} title={current.name} label={t("continueTo", { name: current.name })} sub={t("continue")} testId="home-continue"
              foot={<>
                <Link href={EDITOR} className={buttonClass({ variant: "primary" })}>{t("continueButton")}</Link>
                <span className={s.spacer} />
                <PatternMenu p={currentItem} onlyHere={signedIn && currentItem.where === "browser"} isCurrent {...actions} />
              </>}>
              <PatternLine p={currentItem} lib={lib} />
            </TopCard>
          </TopCards>
        )}

        {nothing ? (
          <EmptyState testId="home-empty" title={t("emptyTitle")} hint={t("emptyHint")}>
            <NewButtons lib={lib} />
          </EmptyState>
        ) : (
          <section>
            {/* as Projects' head (SPEC §15.83): the title and how many, search, the order, the view, what's beside, + New */}
            <ListHead title={t("all")} count={items ? shown.length : null}>
              <SearchField size="md" label={tAll("common.searchFor.designs")} className={listSearchClass} value={query} onChange={(v) => setQuery(v)} disabled={!items} testId="home-search" />
              <Select size="md" label={t("sort")} value={sort} onChange={(v) => setSort(v as Sort)} disabled={!items} testId="home-sort">
                <option value="recent">{t("sortRecent")}</option>
                <option value="name">{t("sortName")}</option>
                <option value="designer">{t("sortDesigner")}</option>
              </Select>
              <ViewSwitch value={view} onChange={setView} label={t("view")} labels={{ gallery: t("viewGallery"), list: t("viewList") }} testId="home-view" />
              <NewMenu lib={lib} />
            </ListHead>
            <Async data={items} failed={failed} onRetry={() => { setFailed(false); refresh(); }} errorTitle={t("listFailed")}
              skeleton={view === "gallery" ? <TileGridSkeleton /> : <RowsSkeleton thumb={52} height={68} />}>
              {() => (<>
              {/* this browser's ones, to move: with the list, not pushing it down after */}
              {onlyHere.length > 0 && (
                <div className={cx(s.banner, s.listNote)} data-testid="home-move">
                  <p>{full ? t("accountFull", { max: full }) : t("onlyHere", { count: onlyHere.length })}</p>
                  <Button variant="primary" size="sm" disabled={!!moving} onClick={() => void move()}>
                    {moving ? t("moving", { done: moving.done, count: moving.count }) : t("move")}
                  </Button>
                </div>
              )}
              {!others.length ? (
              <p className={ui.hint}>{t("noOthers")}</p>
            ) : (
              <div className={s.groups}>
                {(sort === "designer" ? byDesigner(shown, t("noDesigner")) : [{ key: "", title: null, items: shown }]).map((g) => {
                  const list = view === "list"
                    ? <div className={g.title ? undefined : listRowsClass}>{g.items.map((p) => <PatternRow key={p.id} p={p} onlyHere={p.where === "browser"} {...actions} />)}</div>
                    : <div className={s.grid}>{g.items.map((p) => <PatternCard key={p.id} p={p} onlyHere={p.where === "browser"} {...actions} />)}</div>;
                  return g.title ? <Card key={g.key} title={g.title} meta={String(g.items.length)} flush={view === "list"} testId="designer-group">{list}</Card> : <div key={g.key}>{list}</div>;
                })}
              </div>
            )}
            </>)}
            </Async>
            {q && !shown.length && <EmptyState title={t("noMatch")} />}
          </section>
        )}
      </main>
      <HomeFooter />
    </div>
  );
}

const VIEWS = ["gallery", "list"] as const;

const mb = (bytes: number) => (bytes ? Math.max(0.1, Math.round(bytes / 104857.6) / 10) : 0);

/** "2 hours ago", in the page's language. */
function useAgo(time: number): string {
  const locale = useLocale();
  // "now" as the page was opened: a time shown doesn't change under the reader
  const [now] = useState(Date.now);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const s = (time - now) / 1000;
  for (const [unit, size] of [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]] as const)
    if (Math.abs(s) >= size) return rtf.format(Math.round(s / size), unit);
  return rtf.format(0, "minute");
}

/**
 * Start something new: a blank pattern, from a photo, an .oxs or a PDF chart, or a work file — chosen here (a blank
 * one's settings asked, a PDF chart said first what it is, SPEC §15.46), then on to the editor.
 */
function useStarts(lib: Library) {
  const router = useRouter();
  const [asking, setAsking] = useState<null | "blank" | "pdf">(null);
  const [inventory, setInventory] = useState<CustomColor[] | null>(null);
  const close = () => setAsking(null);
  const dialog =
    asking === "blank" ? (
      <NewPatternForm
        inventory={inventory}
        signedIn
        onCreate={(options) => {
          requestStart({ kind: "create", options });
          router.push(EDITOR);
        }}
        onClose={close}
      />
    ) : asking === "pdf" ? (
      <PdfPatternIntro
        onClose={close}
        onPick={async () => {
          const f = await pickFile(".pdf,application/pdf");
          if (!f) return;
          requestStart({ kind: "pdf", file: f });
          router.push(EDITOR);
        }}
      />
    ) : null;
  return {
    dialog,
    // a new pattern: only while the account has room for one (QW5) — said before anything is picked
    blank: () => {
      if (!ensurePatternRoomNow()) return;
      // your own brands offered too, as in the editor
      void lib.threads().then(setInventory);
      setAsking("blank");
    },
    pdf: () => ensurePatternRoomNow() && setAsking("pdf"),
    oxs: async () => {
      if (!ensurePatternRoomNow()) return;
      const f = await pickFile(".oxs,.xsd");
      if (!f) return;
      requestStart({ kind: "file", file: f });
      router.push(EDITOR);
    },
    picture: async () => {
      if (!ensurePatternRoomNow()) return;
      const f = await pickFile(PICTURE_ACCEPT);
      if (!f) return;
      requestStart({ kind: "image", file: f });
      router.push(EDITOR);
    },
    // a work file may be a pattern the account has already: the editor asks once it has read which
    file: async () => {
      const f = await pickFile(".xbird");
      if (!f) return;
      requestStart({ kind: "file", file: f });
      router.push(EDITOR);
    },
  };
}

function NewMenu({ lib }: { lib: Library }) {
  const t = useTranslations("home");
  const go = useStarts(lib);
  return (
    <span data-testid="home-new">
      {go.dialog}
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
    <div className={s.emptyButtons}>
      {go.dialog}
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
  const n = (v: number) => v.toLocaleString(locale);
  return <span className={s.lineFact} data-testid="home-facts">{[p.designer, t("size", { w: p.w, h: p.h }), d && t("factColours", { colours: d.colours, stitches: n(d.stitches) }), t("factEdited", { when: ago })].filter(Boolean).join(" · ")}</span>;
}

/** Designs by their designer, a group each (A–Z; none last). */
function byDesigner(list: PatternSummary[], none: string) {
  const names = [...new Set(list.map((p) => p.designer?.trim() ?? ""))].sort((a, b) => (!a ? 1 : !b ? -1 : a.localeCompare(b)));
  return names.map((name) => ({ key: name || "—", title: name || none, items: list.filter((p) => (p.designer?.trim() ?? "") === name) }));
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
    await lib.remove(p.id);
    onDone();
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

