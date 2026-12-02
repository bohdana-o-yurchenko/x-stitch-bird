"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { accountUsage, createLibrary, type AccountUsage, type AttachedPhoto, type Library } from "@/editor/library";
import type { PatternDetails } from "@/core/pattern/stats";
import type { CustomColor } from "@/core/pattern/types";
import { requestStart, takeHandedBack } from "@/editor/startRequest";
import type { PatternSummary } from "@/editor/types";
import { EDITOR, Link, useRouter } from "@/i18n/navigation";
import { pickFile } from "@/platform/files";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { useFeature } from "../account/useFeature";
import { Dropdown, Modal, cx, ui, type MenuItem } from "../common/widgets";
import { NewPatternForm } from "../dialogs/NewPatternDialog";
import { PdfPatternIntro } from "../dialogs/simpleDialogs";
import { HomeFooter } from "./HomeHeader";
import { Tile, TopCard, TopCards, usePreview } from "./Tiles";
import { Card } from "../projects/Card";
import { useChoice } from "../threads/useChoice";
import s from "./home.module.css";

type Current = NonNullable<Awaited<ReturnType<Library["current"]>>>;

const SORTS = ["recent", "name", "designer"] as const;
type Sort = (typeof SORTS)[number];
/** From this many patterns on, the list gets search. */
const MANY = 8;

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
  const user = u ? { id: u.id, email: u.email, ...(u.name ? { name: u.name } : {}) } : null;
  const signedIn = !!user;
  const [items, setItems] = useState<PatternSummary[] | null>(null);
  const [current, setCurrent] = useState<Current | null>(null);
  const [moving, setMoving] = useState<{ done: number; count: number } | null>(null);
  /** The account filled up while moving: how many it holds at most. */
  const [full, setFull] = useState<number | null>(null);
  const tAll = useTranslations();
  /** A word after an action ("the copy is only in this browser"), or why a new pattern didn't come in (a bad file). */
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    const back = takeHandedBack();
    // read once, on arrival back from the editor
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (back) setNotice(tAll(back.key, back.values));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [view, setView] = useChoice("stitchwork.patternsView", VIEWS, "gallery");
  const [usage, setUsage] = useState<AccountUsage | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useChoice<Sort>("stitchwork.patternsSort", SORTS, "recent");
  /** When the page was opened: "edited" for the last pattern while its saved copy isn't listed yet. */
  const [openedAt] = useState(Date.now);

  const refresh = () => {
    void lib.list().then(setItems).catch(() => setItems([]));
    void lib.current().then(setCurrent);
    if (u) void accountUsage().then(setUsage);
  };
  useEffect(() => {
    if (isPending) return;
    lib.setSignedIn(!!u);
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lib, isPending, u?.id]);

  const onlyHere = signedIn ? (items ?? []).filter((p) => p.where === "browser") : [];
  const move = async () => {
    setMoving({ done: 0, count: onlyHere.length });
    const r = await lib.moveToAccount(onlyHere.map((p) => p.id), (done) => setMoving({ done, count: onlyHere.length }));
    setFull(r.limit ?? null);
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
  const actions = { lib, signedIn, onChanged: refresh, onNotice: setNotice };

  // signed out there is only the editor (SPEC §15.39)
  if (!allowed) return null;
  return (
    <div className={s.page}>

      <main className={s.main}>
        {current && currentItem && (
          // the same card as Projects' in focus (SPEC §15.83)
          <TopCards>
            <TopCard href={EDITOR} src={current.preview} title={current.name} label={t("continueTo", { name: current.name })} sub={t("continue")} testId="home-continue"
              foot={<>
                <Link href={EDITOR} className={cx(ui.btn, ui.primary)}>{t("continueButton")}</Link>
                <span className={s.spacer} />
                <PatternMenu p={currentItem} onlyHere={signedIn && currentItem.where === "browser"} isCurrent {...actions} />
              </>}>
              <PatternLine p={currentItem} lib={lib} />
            </TopCard>
          </TopCards>
        )}

        {notice && (
          <div className={s.banner} role="status" data-testid="home-notice">
            <p>{notice}</p>
            <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => setNotice(null)}>{t("ok")}</button>
          </div>
        )}

        {onlyHere.length > 0 && (
          <div className={s.banner} data-testid="home-move">
            <p>{full ? t("accountFull", { max: full }) : t("onlyHere", { count: onlyHere.length })}</p>
            <button type="button" className={cx(ui.btn, ui.primary, ui.sm)} disabled={!!moving} onClick={() => void move()}>
              {moving ? t("moving", { done: moving.done, count: moving.count }) : t("move")}
            </button>
          </div>
        )}

        {nothing ? (
          <section className={s.empty} data-testid="home-empty">
            <Image src="/icon.svg" alt="" width={72} height={72} unoptimized />
            <h1>{t("emptyTitle")}</h1>
            <p className={ui.hint}>{t("emptyHint")}</p>
            <NewButtons lib={lib} />
          </section>
        ) : (
          <section>
            {/* as Projects' head (SPEC §15.83): the title and how many, search, the order, the view, what's beside, + New */}
            <div className={s.listHead}>
              <h2>{t("all")}<span className={s.listCount}>{items ? shown.length : ""}</span></h2>
              <span className={s.spacer} />
              {others.length > MANY && <input className={s.search} type="search" placeholder={t("search")} aria-label={t("search")} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setQuery("")} />}
              {others.length > 1 && (
                <select className={s.sort} aria-label={t("sort")} value={sort} onChange={(e) => setSort(e.target.value as Sort)} data-testid="home-sort">
                  <option value="recent">{t("sortRecent")}</option>
                  <option value="name">{t("sortName")}</option>
                  <option value="designer">{t("sortDesigner")}</option>
                </select>
              )}
              <div className={cx(ui.seg, s.viewSwitch)} role="group" aria-label={t("view")}>
                <button type="button" className={cx(view === "gallery" && ui.on)} aria-pressed={view === "gallery"} onClick={() => setView("gallery")}>{t("viewGallery")}</button>
                <button type="button" className={cx(view === "list" && ui.on)} aria-pressed={view === "list"} onClick={() => setView("list")} data-testid="home-view-list">{t("viewList")}</button>
              </div>
              {usage && <StorageButton usage={usage} />}
              <NewMenu lib={lib} />
            </div>
            {!items ? (
              <p className={ui.hint}>{t("loading")}</p>
            ) : !others.length ? (
              <p className={ui.hint}>{t("noOthers")}</p>
            ) : (
              <div className={s.groups}>
                {(sort === "designer" ? byDesigner(shown, t("noDesigner")) : [{ key: "", title: null, items: shown }]).map((g) => {
                  const list = view === "list"
                    ? <div className={g.title ? undefined : s.lines}>{g.items.map((p) => <PatternRow key={p.id} p={p} onlyHere={p.where === "browser"} {...actions} />)}</div>
                    : <div className={s.grid}>{g.items.map((p) => <PatternCard key={p.id} p={p} onlyHere={p.where === "browser"} {...actions} />)}</div>;
                  return g.title ? <Card key={g.key} title={g.title} meta={String(g.items.length)} flush={view === "list"} testId="designer-group">{list}</Card> : <div key={g.key}>{list}</div>;
                })}
              </div>
            )}
            {q && !shown.length && <p className={ui.hint}>{t("noMatch")}</p>}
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
    blank: () => {
      // your own brands offered too, as in the editor
      void lib.threads().then(setInventory);
      setAsking("blank");
    },
    pdf: () => setAsking("pdf"),
    oxs: async () => {
      const f = await pickFile(".oxs,.xsd");
      if (!f) return;
      requestStart({ kind: "file", file: f });
      router.push(EDITOR);
    },
    picture: async () => {
      const f = await pickFile("image/*");
      if (!f) return;
      requestStart({ kind: "image", file: f });
      router.push(EDITOR);
    },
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
      <Dropdown
        className={cx(ui.btn, ui.primary)}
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
      <button type="button" className={cx(ui.btn, ui.primary)} onClick={go.blank}>{t("newBlank")}</button>
      <button type="button" className={ui.btn} onClick={() => void go.picture()}>{t("newPicture")}</button>
      <button type="button" className={ui.btn} onClick={go.pdf}>{t("newPdf")}</button>
      <button type="button" className={cx(ui.btn, ui.ghost)} onClick={() => void go.file()}>{t("openFile")}</button>
    </div>
  );
}

type Actions = { lib: Library; signedIn: boolean; onChanged: () => void; onNotice: (text: string) => void };
type ItemProps = Actions & { p: PatternSummary; onlyHere: boolean };

const openHref = (p: PatternSummary) => ({ pathname: EDITOR, query: { open: p.id } });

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
  const projects = useFeature("projects");
  const t = useTranslations("home");
  const router = useRouter();
  const [dialog, setDialog] = useState<null | "rename" | "photos" | "delete">(null);
  const download = async () => {
    if (!(await lib.downloadXbird(p))) onNotice(t("downloadFailed"));
  };
  const duplicate = async () => {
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
    ...(isCurrent ? [] : [{ label: t("openIt"), onClick: () => router.push(openHref(p)) }, "-" as const]),
    ...(projects === "use" ? [{ label: t("startProject"), onClick: () => router.push(`/projects?new=${encodeURIComponent(p.id)}`) }, "-" as const] : []),
    { label: t("download"), onClick: () => void download() },
    { label: t("rename"), onClick: () => setDialog("rename") },
    ...(signedIn ? [{ label: t("duplicate"), onClick: () => void duplicate() }] : []),
    { label: t("photos"), onClick: () => setDialog("photos") },
    ...(onlyHere ? [{ label: t("keepInAccount"), onClick: () => void keep() }] : []),
    ...(signedIn ? ["-" as const, { label: t("delete"), onClick: () => setDialog("delete") }] : []),
  ];
  return (
    <>
      <Dropdown className={s.more} title={t("more", { name: p.name })} label="⋯" items={items} />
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
      <label className={ui.field}>
        {t("renameLabel")}
        <input className={ui.input} autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && name.trim() && void save().then(onClose)} data-testid="rename-input" />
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
      {!list && <p className={ui.hint}>{t("loading")}</p>}
      {list && !list.length && <p className={ui.hint}>{t("photosNone")}</p>}
      {list && list.length > 0 && (
        <>
          <p className={ui.hint} style={{ marginTop: 0 }}>{t("photosHint")}</p>
          <ul className={s.photoList} data-testid="photos-list">
            {list.map((x) => (
              <li key={x.key}>
                <span className={s.photoThumb} style={x.url ? { backgroundImage: `url(${x.url})` } : undefined} />
                <span className={s.photoName}>
                  <b>{x.kind === "underlay" ? t("photoUnderlay") : x.name || t("photoWindow")}</b>
                  <span className={ui.hint}>{mb(x.bytes)} MB</span>
                </span>
                <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => void remove([x.key])}>{t("photoRemove")}</button>
              </li>
            ))}
          </ul>
        </>
      )}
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
  return (
    <Tile href={openHref(p)} src={src} overlay={t("size", { w: p.w, h: p.h })} title={p.name} label={t("open", { name: p.name })} testId="home-pattern"
      sub={onlyHere ? <span className={s.warn}>{t("onlyHereChip")}</span> : ago}
      menu={<PatternMenu {...props} />} />
  );
}

/** List (SPEC §15.37, §15.83): a row as Projects' — the picture, the name, one line of what it is; ⋯. All of it opens it. */
function PatternRow(props: ItemProps) {
  const { p, lib, onlyHere } = props;
  const t = useTranslations("home");
  const src = usePreview(lib, p);
  return (
    <div className={s.line} data-testid="home-pattern">
      <span className={s.lineThumb}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt="" /> : null}
      </span>
      <span className={s.lineText}>
        <Link href={openHref(p)} className={s.lineName} aria-label={t("open", { name: p.name })}>{p.name}</Link>
        <span className={s.lineFacts}>
          {onlyHere && <span className={s.warn}>{t("onlyHereChip")}</span>}
          <PatternLine p={p} lib={lib} />
        </span>
      </span>
      <PatternMenu {...props} />
    </div>
  );
}

/**
 * The account's storage in one number (SPEC §15.40): how full its closer-to-full limit is — patterns or photos,
 * whichever is nearer its end (that's the one that stops you). A small bar, amber from 80 %, red when full; the
 * details on hover; it leads to the Account page with both limits.
 */
function StorageButton({ usage }: { usage: AccountUsage }) {
  const t = useTranslations("home");
  const share = Math.min(1, Math.max(usage.patterns / usage.maxPatterns, usage.photos / usage.maxPhotos));
  const level = share >= 1 ? "full" : share >= 0.8 ? "high" : "ok";
  const details = t("storageHint", { patterns: usage.patterns, maxPatterns: usage.maxPatterns, photos: mb(usage.photos), maxPhotos: Math.round(usage.maxPhotos / 1048576) });
  return (
    <Link href="/account" className={s.storage} data-level={level} title={details} aria-label={`${t("storage", { percent: Math.round(share * 100) })} — ${details}`} data-testid="home-usage">
      <span className={s.storageBar}><span style={{ width: `${Math.max(share * 100, 3)}%` }} /></span>
      {t("storage", { percent: Math.round(share * 100) })}
    </Link>
  );
}
