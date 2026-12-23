import { THUMBS_CACHE } from "@/core/storageKey";
import { parsePattern } from "@/core/formats/json/parse";
import { serializePattern, XBIRD_VERSION, type FileVersion, type PatternFile } from "@/core/formats/json/serialize";
import { newPatternId } from "@/core/pattern/createPattern";
import { patternStats, type PatternDetails } from "@/core/pattern/stats";
import { needsOf, onFabric, type Needs, type ProjectFabric } from "@/core/projects/projects";
import { buildPalette } from "@/core/pattern/palette";
import { usedColourIds } from "@/core/pattern/brands";
import { needsFromHeader } from "@/core/pattern/header";
import { usedSpecials } from "@/core/specials/specials";
import { ALL_SYMBOLS } from "@/core/symbols/symbols";
import type { CustomColor } from "@/core/pattern/types";
import { pictureIdsOf } from "@/persistence";
import { account, accountApi, accountPatternApi, accountUsageApi, createPersistence, versionApi, type AccountUsage, type Persistence, type PatternSummary, accountList, deleteOwnerDb, patternEvents, setPatternOwner } from "@/persistence";
import { downloadFile } from "@/platform/files";
import type { Translate } from "@/core/labels/keyLabel";
import type { ImageFormat } from "./actions/importExport";
import { PATTERN_EXT, safeName } from "./actions/fileNames";
import { shoppingList } from "@/core/calculator/shopping";
import { ImageService } from "./images/ImageService";
import { isProjectColour, sameThread } from "./threads/inventory";
import { fetchCached, forgetCached, peek } from "./sessionCache";
import { accountSync } from "./sync/account";
import { OWN_COLOURS, peekKinds, readKinds, removeItem, saveOwnColour } from "./sync/kinds";

/** One's own colours' kinds in the records (B68 016). */

/*
 * What exports and reads files (every exporter, the chart renderer, the PDF and .oxs readers) comes by import() when
 * it's used — never with this module, which every page loads for its lists (B68 §19 W5).
 */
const files = () => import("./actions/importExport");
const readPatternFileWith: typeof import("./actions/importExport").readPatternFileWith = async (...a) => (await files()).readPatternFileWith(...a);

/*
 * Saved patterns outside the editor (SPEC §15.26, the My patterns page): this browser's and, signed in, the
 * account's — listed, previewed, deleted, and this browser's moved into the account.
 */

export type { AccountUsage };
/** The Export menu's choices (SPEC §15.27), for a saved pattern. */
export type PatternExport = "pdfChart" | "pdfPk" | "csv" | "oxs" | ImageFormat;
export type { UsageTotal } from "@/core/usage/featureUsage";
/** Feature usage totals for the stats page (SPEC §15.55); null when not an admin, or offline. */
export { fetchUsageTotals as usageTotals } from "@/persistence";

/** What the signed-in account holds against its limits (SPEC §15.35); null signed out or offline. */
/** The account's usage; `signedIn`: the session says so (read even before a library has been told). */
export const accountUsage = (signedIn = false): Promise<AccountUsage | null> => {
  if (signedIn) account.signedIn = true;
  return accountUsageApi.get();
};

/** A photo attached to a pattern (SPEC §15.37, Photos…): a photo window, or the image behind the chart. */
export interface AttachedPhoto {
  /** The window's id, or "underlay". */
  key: string;
  kind: "window" | "underlay";
  name: string;
  /** Its picture and marks (or the straighten source), in bytes. */
  bytes: number;
  /** A link to show it (an object URL; revoke when done). */
  url: string | null;
}

/** Longest side of a preview picture, in pixels. */
const PREVIEW_SIZE = 480;

/**
 * Before signing out: the account's patterns leave this browser (it may be a shared computer) — and the draft with
 * them when it's one of those. Patterns only here stay; nothing goes if the account can't be reached. The ids gone.
 */
export async function forgetAccountHere(persistence: Persistence): Promise<string[]> {
  forgetCached();
  // the thumbnails the installed app kept (B68 §15)
  void globalThis.caches?.delete(THUMBS_CACHE).catch(() => {});
  const gone = (await persistence.patterns.trimCache?.({ all: true }).catch(() => [])) ?? [];
  accountList.set(undefined);
  // their photo windows too — those the account surely has
  await persistence.pictures?.forget(gone).catch(() => {});
  const draft = await persistence.draft.load().catch(() => null);
  if (draft && gone.includes(draft.id)) await persistence.draft.clear?.();
  return gone;
}

export function createLibrary(persistence: Persistence = createPersistence()) {
  /** A colour picture of a pattern file, its long side about PREVIEW_SIZE pixels. */
  async function draw(doc: unknown): Promise<HTMLCanvasElement> {
    const [{ renderChartImage }, { defaultCanvasTheme }] = await Promise.all([import("@/render/exportChart"), import("@/render/theme")]);
    const { pattern } = parsePattern(doc, ALL_SYMBOLS);
    const cell = Math.max(1, Math.floor(PREVIEW_SIZE / Math.max(pattern.w, pattern.h)));
    return renderChartImage(pattern, buildPalette(pattern), "color", defaultCanvasTheme, { heading: "", key: [] }, cell);
  }

  /** …of a pattern kept in this browser. */
  async function drawPreview(id: string): Promise<HTMLCanvasElement | null> {
    const doc = await persistence.patterns.load(id);
    return doc ? await draw(doc) : null;
  }

  const images = new ImageService(persistence.images);

  /** The pattern file: this browser's copy, or the account's. */
  const fileOf = (id: string) => persistence.patterns.load(id).catch(() => null);

  /** Its photo windows and underlay, the account's brought into this browser first (with their pictures). */
  async function records(id: string) {
    return { refs: await persistence.references.load(id).catch(() => []), underlay: await persistence.underlays.load(id).catch(() => null) };
  }

  /** Bytes of these pictures here. */
  async function bytesOf(ids: (string | null | undefined)[]) {
    let n = 0;
    for (const id of new Set(ids.filter((x): x is string => !!x))) n += (await persistence.images.get(id).catch(() => null))?.size ?? 0;
    return n;
  }

  /** The draft (the pattern last worked on) when it's this one. */
  async function draftOf(id: string): Promise<PatternFile | null> {
    const d = await persistence.draft.load().catch(() => null);
    return d?.id === id ? d : null;
  }

  /** Which saved patterns use each thread and bead (SPEC §15.57): colour id → patterns, every pattern read once. */
  async function readColourUses(): Promise<Map<string, PatternSummary[]>> {
    const uses = new Map<string, PatternSummary[]>();
    for (const p of await persistence.patterns.list().catch(() => [])) {
      // the account's header says which colours it uses (B68 §19 W6): no document is read for it
      if (p.header?.colourIds && p.where !== "browser") {
        for (const id of p.header.colourIds) uses.set(id, [...(uses.get(id) ?? []), p]);
        continue;
      }
      const doc = await fileOf(p.id);
      if (!doc) continue;
      try {
        for (const id of usedColourIds(parsePattern(doc, ALL_SYMBOLS).pattern)) {
          const list = uses.get(id) ?? [];
          list.push(p);
          uses.set(id, list);
        }
      } catch {
        // a pattern that can't be read uses nothing here
      }
    }
    return uses;
  }

  /** Which saved patterns are set to each real fabric (SPEC §15.69): fabric id → patterns, every pattern read once. */
  async function readFabricUses(): Promise<Map<string, PatternSummary[]>> {
    const uses = new Map<string, PatternSummary[]>();
    const add = (id: string | undefined, p: PatternSummary) => id && uses.set(id, [...(uses.get(id) ?? []), p]);
    for (const p of await persistence.patterns.list().catch(() => [])) {
      // the account's header names its fabric: no document is read for it
      if (p.header && p.where !== "browser") {
        add(p.header.fabric.fabricRef?.id, p);
        continue;
      }
      const doc = await fileOf(p.id);
      if (!doc) continue;
      try {
        add(parsePattern(doc, ALL_SYMBOLS).pattern.fabricRef?.id, p);
      } catch {
        // a pattern that can't be read uses no fabric here
      }
    }
    return uses;
  }

  return {
    /** Tell storage who is signed in (from the session). */
    setSignedIn(on: boolean) {
      account.signedIn = on;
    },
    list: (): Promise<PatternSummary[]> => persistence.patterns.list(),
    /** The patterns changed behind the page (the account's list, a delete elsewhere): read `list` again. */
    onList: (f: () => void) => patternEvents.subscribe((e) => (e.type === "list" || e.type === "gone") && f()),
    /**
     * Your own threads and beads in the account (SPEC §15.28) — the records engine's floss and beads (B68 step B):
     * from this device at once; null when no account is open or it can't be read.
     */
    threads: (): Promise<CustomColor[] | null> => readKinds<CustomColor>(OWN_COLOURS),
    /** The own threads this device has (undefined: not yet) — to draw the page at once. */
    peekThreads: () => peekKinds<CustomColor>(OWN_COLOURS),
    /** Kept here at once, synced behind; false only when this device couldn't keep it. */
    saveThread: saveOwnColour,
    async removeThread(id: string): Promise<boolean> {
      return removeItem(OWN_COLOURS, id);
    },
    /** Which patterns use each colour, as read last in this tab (undefined: not yet). */
    peekColourUses: () => peek<Map<string, PatternSummary[]>>("colourUses"),
    /** Which saved patterns use each thread and bead (SPEC §15.57), kept for this tab and read again on each ask. */
    colourUses: (): Promise<Map<string, PatternSummary[]>> => fetchCached("colourUses", readColourUses).then((m) => m ?? new Map()),
    /** Which patterns are set to each fabric, as read last in this tab (undefined: not yet). */
    peekFabricUses: () => peek<Map<string, PatternSummary[]>>("fabricUses"),
    /** Which saved patterns are set to each real fabric (SPEC §15.69), kept for this tab and read again on each ask. */
    fabricUses: (): Promise<Map<string, PatternSummary[]>> => fetchCached("fabricUses", readFabricUses).then((m) => m ?? new Map()),
    /** Which saved patterns use each special stitch (SPEC §15.62): stitch id → patterns, every pattern read once. */
    async specialUses(): Promise<Map<string, PatternSummary[]>> {
      const uses = new Map<string, PatternSummary[]>();
      for (const p of await persistence.patterns.list().catch(() => [])) {
        const doc = await fileOf(p.id);
        if (!doc) continue;
        try {
          for (const id of usedSpecials(parsePattern(doc, ALL_SYMBOLS).pattern)) uses.set(id, [...(uses.get(id) ?? []), p]);
        } catch {
          // a pattern that can't be read uses nothing here
        }
      }
      return uses;
    },
    forgetAccountHere: () => forgetAccountHere(persistence),

    /**
     * Deletes the account and everything in it (SPEC §15.38), `email` typed to confirm; then this browser's copies
     * of its patterns go too (patterns only in this browser stay). False when it wasn't deleted.
     */
    async deleteAccount(email: string): Promise<boolean> {
      const theirs = (await persistence.patterns.list().catch(() => [])).filter((p) => p.where !== "browser").map((p) => p.id);
      const user = accountSync.get().user;
      if (!(await accountApi.remove(email))) return false;
      for (const id of theirs) await persistence.patterns.remove(id).catch(() => {});
      const draft = await persistence.draft.load().catch(() => null);
      if (draft && theirs.includes(draft.id)) await persistence.draft.clear?.();
      // its database goes too (B68 §13.1 D3) — what's only on this device moved out of it first
      if (user) {
        await setPatternOwner(null, user).catch(() => {});
        await accountSync.use(null);
        await deleteOwnerDb(user);
      }
      return true;
    },

    /** Deleted here and from the account; when it's the pattern last worked on, the editor starts afresh. */
    async remove(id: string): Promise<(() => Promise<boolean>) | null> {
      // what comes back with Undo: the pattern, its photo windows and underlay (its older versions don't)
      const doc = (await draftOf(id)) ?? (await fileOf(id));
      const { refs, underlay } = await records(id);
      await persistence.patterns.remove(id);
      if (await draftOf(id)) await persistence.draft.clear?.();
      if (!doc) return null;
      return async () => {
        if (!(await persistence.patterns.save(doc, { base: null })).ok) return false;
        if (refs.length) await persistence.references.save(id, refs);
        if (underlay) await persistence.underlays.save(id, underlay);
        return true;
      };
    },

    /**
     * The pattern as a .xbird work file (SPEC §15.37) — the same as the editor's Download: its photo windows,
     * underlay and versions (this browser's and the account's) inside. False when it can't be had.
     */
    async downloadXbird(p: PatternSummary): Promise<boolean> {
      const doc = (await draftOf(p.id)) ?? (await fileOf(p.id));
      if (!doc) return false;
      const { refs, underlay } = await records(p.id);
      const repo = persistence.snapshots;
      const versions: FileVersion[] = [];
      for (const s of await repo.list(p.id).catch(() => [])) {
        const full = await repo.get(p.id, s.time).catch(() => null);
        if (full) versions.push({ time: full.time, reason: full.reason, doc: JSON.parse(full.data) as PatternFile });
      }
      // signed in: the account's versions this browser hasn't got
      const theirs = account.signedIn ? ((await versionApi.list(p.id).catch(() => null)) ?? []) : [];
      const missing = theirs.map((v) => v.time).filter((t) => !versions.some((v) => v.time === t));
      for (let i = 0; i < missing.length; i += 10) versions.push(...((await versionApi.get(p.id, missing.slice(i, i + 10)).catch(() => null)) ?? []));
      versions.sort((a, b) => a.time - b.time);
      const file: PatternFile = {
        ...doc,
        xbird: XBIRD_VERSION,
        refs: await images.refsToFile(refs),
        ...(underlay ? { underlay: await images.underlayToFile(underlay) } : {}),
        ...(versions.length ? { versions } : {}),
        saved: p.updatedAt,
      };
      downloadFile(`${safeName(doc)}.${PATTERN_EXT}`, new Blob([JSON.stringify(file)], { type: "application/json" }));
      return true;
    },

    /** A new name, here and in the account (and in the draft, when it's the pattern last worked on). */
    async rename(p: PatternSummary, name: string): Promise<boolean> {
      const clean = name.trim();
      const doc = (await draftOf(p.id)) ?? (await fileOf(p.id));
      if (!doc || !clean) return false;
      const renamed = { ...doc, name: clean };
      if (await draftOf(p.id)) persistence.draft.save(renamed);
      return (await persistence.patterns.save(renamed)).ok;
    },

    /**
     * Whether the pattern can be opened now (quick wins QW4): online, always (the account has it); offline, only when
     * this device has its file (the draft, or its copy here) — else opening it would land in the editor with nothing.
     */
    async openable(id: string): Promise<boolean> {
      if (typeof navigator === "undefined" || navigator.onLine) return true;
      return !!((await draftOf(id)) ?? (await fileOf(id)));
    },

    /**
     * A copy, "<name> (copy)", with its photo windows and underlay (the pictures are shared, not stored twice); not
     * its versions. `limit`: the account is full — the copy is in this browser only.
     */
    async duplicate(p: PatternSummary, name: string): Promise<{ id: string; limit?: number } | null> {
      const doc = (await draftOf(p.id)) ?? (await fileOf(p.id));
      if (!doc) return null;
      const copy: PatternFile = { ...doc, id: newPatternId(), name };
      const r = await persistence.patterns.save(copy, { base: null });
      if (!r.ok) return null;
      const { refs, underlay } = await records(p.id);
      if (refs.length) await persistence.references.save(copy.id, refs);
      if (underlay) await persistence.underlays.save(copy.id, underlay);
      return { id: copy.id, ...(r.limit ? { limit: r.limit } : {}) };
    },

    /**
     * A pattern file (.xbird, .oxs, .xsd) kept with the saved patterns as it is, without opening it (SPEC §15.79: a
     * project from a file). Colours no brand here has stay the pattern's own. One already here (a .xbird of it): that
     * one. Null when the file can't be read or saved.
     */
    async addFile(file: File): Promise<PatternSummary | null> {
      try {
        const { pattern } = await readPatternFileWith(ALL_SYMBOLS, file, { unmatched: "project" });
        const have = (await persistence.patterns.list().catch(() => [])).find((p) => p.id === pattern.id);
        if (have) return have;
        pattern.id = pattern.id || newPatternId();
        if (!pattern.name || /^(Untitled|Imported) pattern$/.test(pattern.name)) pattern.name = file.name.replace(/\.[^.]+$/, "");
        const doc = serializePattern(pattern);
        const r = await persistence.patterns.save(doc, { base: null });
        if (!r.ok) return null;
        return { id: doc.id, name: doc.name, w: pattern.w, h: pattern.h, updatedAt: Date.now(), where: r.account ? "account" : "browser" };
      } catch {
        return null;
      }
    },

    /** The pattern's photos: its windows (photo + marks) and the image behind the chart. */
    async photos(p: PatternSummary): Promise<AttachedPhoto[]> {
      const { refs, underlay } = await records(p.id);
      const url = async (id: string) => {
        const b = await persistence.images.get(id).catch(() => null);
        return b ? URL.createObjectURL(b) : null;
      };
      const list: AttachedPhoto[] = [];
      // a PDF counts as the PDF (and its pages' marks), shown by its page drawn here (SPEC §15.41)
      for (const r of refs) list.push({ key: r.id, kind: "window", name: r.name, bytes: await bytesOf(pictureIdsOf([r], null)), url: await url(r.image) });
      if (underlay) list.push({ key: "underlay", kind: "underlay", name: "", bytes: await bytesOf(pictureIdsOf([], underlay)), url: await url(underlay.image) });
      return list;
    },

    /** Takes photos off the pattern (and so out of the account's room for photos): window ids, or "underlay". */
    async removePhotos(p: PatternSummary, keys: string[]) {
      const { refs, underlay } = await records(p.id);
      const left = refs.filter((r) => !keys.includes(r.id));
      if (left.length !== refs.length) await persistence.references.save(p.id, left);
      if (underlay && keys.includes("underlay")) await persistence.underlays.save(p.id, null);
    },

    /** The pattern last worked on in the editor (its draft): to continue with, at the top of the page. */
    async current(): Promise<{ id: string; name: string; w: number; h: number; count: number; preview: string | null } | null> {
      const doc = await persistence.draft.load().catch(() => null);
      if (!doc) return null;
      try {
        const { pattern } = parsePattern(doc, ALL_SYMBOLS);
        let preview: string | null = null;
        try {
          preview = (await draw(doc)).toDataURL("image/png");
        } catch {
          // no canvas: the card shows without a picture
        }
        return { id: pattern.id, name: pattern.name, w: pattern.w, h: pattern.h, count: pattern.count, preview };
      } catch {
        return null;
      }
    },

    /**
     * A pattern's figures for the patterns list (SPEC §15.36): worked out here from this browser's copy (its photos
     * and versions here), or the account's for a pattern only there. Null when unknown.
     */
    async details(p: PatternSummary): Promise<PatternDetails | null> {
      const doc = (await draftOf(p.id)) ?? (p.where === "account" ? null : await persistence.patterns.load(p.id).catch(() => null));
      if (!doc) return p.details ?? null;
      try {
        const stats = patternStats(parsePattern(doc, ALL_SYMBOLS).pattern);
        const records = (await persistence.pictures?.localRecords(p.id).catch(() => null)) ?? { refs: [], underlay: null };
        // what the account keeps (a PDF, not its drawn pages, SPEC §15.41)
        const photoBytes = await bytesOf(pictureIdsOf(records.refs, records.underlay));
        const versions = (await persistence.snapshots.list(p.id).catch(() => [])).length;
        return {
          ...stats,
          bytes: new Blob([JSON.stringify(doc)]).size,
          photos: { count: records.refs.length + (records.underlay ? 1 : 0), bytes: photoBytes },
          versions: Math.max(versions, p.details?.versions ?? 0),
        };
      } catch {
        return p.details ?? null;
      }
    },

    /** An address for the pattern's preview: the account's picture when it has one, else drawn here. */
    async previewUrl(p: PatternSummary): Promise<string | null> {
      if (p.where !== "browser" && p.hasPreview) return accountPatternApi.previewUrl(p.id, p.previewVersion);
      if (p.where === "account") return null;
      try {
        return (await drawPreview(p.id))?.toDataURL("image/png") ?? null;
      } catch {
        return null;
      }
    },

    /**
     * What a pattern needs for a project (SPEC §15.71): its floss in metres, beads, fabric — from the account's header
     * of it when there is one (no document read, B68 §19 W2), else its saved file (the draft when it's the one being
     * worked on: always that). Null when it can't be read.
     */
    async needsOf(id: string, fabric?: ProjectFabric, saved?: Pick<PatternSummary, "updatedAt" | "header" | "where">): Promise<Needs | null> {
      const draft = await draftOf(id);
      // the account's header of it — its colours' uses, never the document (B68 §19 W2)
      if (!draft && saved?.header && saved.where !== "browser") {
        const header = await fetchCached(`header:${id}:${saved.updatedAt}`, () => accountPatternApi.header(id));
        if (header) return needsFromHeader(header, fabric);
      }
      const doc = draft ?? (await fileOf(id));
      if (!doc) return null;
      try {
        const pattern = onFabric(parsePattern(doc, ALL_SYMBOLS).pattern, fabric);
        return needsOf(pattern, shoppingList(pattern));
      } catch {
        return null;
      }
    },

    /**
     * A pattern file for a project (SPEC §15.88), read but not kept as a pattern: its name, size, designer, what it needs,
     * a picture of it. Null when it can't be read.
     */
    async readFile(file: Blob, name: string, fabric?: ProjectFabric): Promise<{ name: string; designer?: string; w: number; h: number; needs: Needs; preview: Blob | null } | null> {
      try {
        const { pattern: read } = await readPatternFileWith(ALL_SYMBOLS, new File([file], name), { unmatched: "project" });
        const pattern = onFabric(read, fabric), title = pattern.name && !/^(Untitled|Imported) pattern$/.test(pattern.name) ? pattern.name : name.replace(/\.[^.]+$/, "");
        const preview = fabric ? null : await draw(serializePattern(read)).then((c) => new Promise<Blob | null>((ok) => c.toBlob(ok, "image/png"))).catch(() => null);
        return { name: title, ...(read.meta.designer ? { designer: read.meta.designer } : {}), w: read.w, h: read.h, needs: needsOf(pattern, shoppingList(pattern)), preview };
      } catch {
        return null;
      }
    },

    /** The pattern as another app's file or a chart to print (SPEC §15.88), from a project's page; false: not read. */
    /**
     * A saved pattern exported as the Export menu does it (SPEC §15.92), without opening it: the PDF chart (the print
     * settings used last), Pattern Keeper's PDF (what it can track), the images, the shopping list, the .oxs.
     * "nothing": Pattern Keeper can track none of it.
     */
    async exportPattern(id: string, as: PatternExport, t: Translate): Promise<"done" | "failed" | "nothing"> {
      const doc = (await draftOf(id)) ?? (await fileOf(id));
      if (!doc) return "failed";
      try {
        const { pattern } = parsePattern(doc, ALL_SYMBOLS), base = safeName(doc);
        const [{ exportOxs }, { exportCsv }, { checkPatternKeeper, patternKeeperPdf }, { chartImageOf, chartPdfOf, pdfFonts }, { defaultCanvasTheme }] = await Promise.all([
          import("@/core/formats/oxs/exportOxs"), import("@/core/formats/csv/exportCsv"), import("@/core/formats/pdf/patternKeeper"), files(), import("@/render/theme"),
        ]);
        if (as === "oxs") downloadFile(`${base}.oxs`, exportOxs(pattern));
        else if (as === "csv") downloadFile(`${base}-shopping-list.csv`, exportCsv(pattern, shoppingList(pattern), t));
        else if (as === "pdfChart") downloadFile(`${base}-chart.pdf`, await chartPdfOf(pattern, t));
        else if (as === "pdfPk") {
          const report = checkPatternKeeper(pattern);
          if (!report.supported.size) return "nothing";
          const pdf = await patternKeeperPdf(pattern, report, { fonts: await pdfFonts() });
          downloadFile(`${base}-pattern-keeper.pdf`, new Blob([pdf as BlobPart], { type: "application/pdf" }));
        } else {
          const image = await chartImageOf(pattern, buildPalette(pattern), as, defaultCanvasTheme, t);
          downloadFile(image.name, image.blob);
        }
        return "done";
      } catch (e) {
        console.error(e);
        return "failed";
      }
    },

    /** What the account holds against its limits (SPEC §15.35); null signed out or offline. */
    usage: accountUsage,

    /**
     * Copies patterns kept only in this browser into the account, with their previews. How many went, and `limit`
     * when the account filled up on the way (the rest stay in this browser, SPEC §15.35).
     */
    async moveToAccount(ids: string[], progress?: (done: number) => void): Promise<{ moved: number; limit?: number; tooBig?: number }> {
      let done = 0, tooBig = 0;
      for (const id of ids) {
        const doc = await persistence.patterns.load(id);
        if (!doc) continue;
        const up = await accountPatternApi.save(doc);
        if (!up.ok && up.limit) return { moved: done, limit: up.limit };
        if (!up.ok && up.tooBig) tooBig++;
        if (!up.ok) continue;
        // its own threads and beads come along (SPEC §15.28); opened later, it's one the account knows
        const own = await readKinds<CustomColor>(OWN_COLOURS);
        if (own) for (const c of Object.values(doc.customs ?? {})) if (!isProjectColour(c) && !own.some((x) => x.id === c.id || sameThread(x, c))) await saveOwnColour(c);
        persistence.pictures?.push(id);
        const canvas = await drawPreview(id).catch(() => null);
        if (canvas) await new Promise<void>((ok) => canvas.toBlob((b) => void (b ? accountPatternApi.putPreview(id, b) : Promise.resolve()).finally(ok), "image/png"));
        // counted apart: `progress?.(++done)` skips the count when there's no progress callback
        done++;
        progress?.(done);
      }
      return { moved: done, ...(tooBig && { tooBig }) };
    },
  };
}

export type Library = ReturnType<typeof createLibrary>;

let shared: Library | undefined;
/** The pages' one library, made on first use: each one made listens for the connection on its own. */
export function sharedLibrary(): Library {
  return (shared ??= createLibrary());
}
