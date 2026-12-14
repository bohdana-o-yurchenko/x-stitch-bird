import type { ShoppingList } from "../calculator/types";
import { cleanSetting, fabricSizes } from "../calculator/fabric";
import { patternStats } from "../pattern/stats";
import type { Pattern } from "../pattern/types";
import { canonicalFabricId } from "../fabrics/fabrics";
import { fields, keepUnknown } from "../items/unknown";
import { NAME, NOTE, storedText, type Writing } from "../text/limits";

/*
 * Projects (SPEC §15.71): a pattern being stitched — its status, and where each material comes from: the kit or one's
 * stash. A category (fabric, floss, beads) sets the default; each colour can be switched on its own, and a kit that
 * was short can take an extra amount from the stash on top. What the pattern needs is worked out from it (the
 * calculator) and kept with the project. Pure: plan.ts books the stash, the editor stores, the page shows.
 */

/**
 * In the order a project goes through them (SPEC §15.77): wished-for (books nothing, not in the queue), gathered (its
 * materials set aside), planned (next to start), stitching, paused, finished.
 */
export const STATUSES = ["wish", "kitting", "gathered", "planned", "active", "paused", "done"] as const;
export type Status = (typeof STATUSES)[number];
/** Not finished. */
/**
 * A status change of the diary moved to another day, or (`day` null) taken out (SPEC §15.91). The day it started and
 * the day it was finished follow: the first *stitching* day, the last *finished* one; the last *started* taken out,
 * there's no start any more.
 */
export function withEvent(p: Project, index: number, day: string | null): Project {
  const list = [...(p.events ?? [])];
  const was = list[index];
  if (!was) return p;
  let moved: { day: string; status: Status } | null = null;
  if (day === null) list.splice(index, 1);
  else list[index] = moved = { ...was, day };
  // one a day: the one moved there wins, else the last one; in order of days
  const events = list.filter((e, i) => (moved && e !== moved && e.day === moved.day ? false : e === moved || !list.some((f, j) => j > i && f.day === e.day && f !== moved))).sort((a, b) => a.day.localeCompare(b.day));
  const at = (d: string) => new Date(`${d}T12:00:00`).getTime();
  const firstActive = events.find((e) => e.status === "active")?.day;
  const lastDone = [...events].reverse().find((e) => e.status === "done")?.day;
  const next: Project = { ...p, events };
  if (!events.length) delete next.events;
  // the start: the first *started* left — none left, none (taken out, it's gone; a finish stays: My stats count by it)
  if (was.status === "active") {
    if (firstActive) next.started = at(firstActive);
    else delete next.started;
  }
  if (was.status === "done" && p.status === "done" && lastDone) next.finished = at(lastDone);
  return next;
}

/**
 * A date of the diary that isn't a status change, put right (SPEC §15.91): a start or finish known only by its time
 * (no change of status says it — two on one day, or from before the diary); or (null) a start taken out.
 */
export function withDate(p: Project, what: "started" | "finished", day: string | null): Project {
  if (day === null) {
    // taken out: a start (a finished project keeps its finish — My stats count by it)
    const next = { ...p };
    if (what === "started") delete next.started;
    return next;
  }
  const at = new Date(`${day}T12:00:00`).getTime();
  return { ...p, [what]: at };
}

export const isOpen = (s: Status) => s !== "done";
/** In the queue: its materials are set aside for it, what it lacks is to buy (kitting, kitted, planned, stitching, paused). */
export const inQueue = (s: Status) => s === "kitting" || s === "gathered" || s === "planned" || s === "active" || s === "paused";
/** Who gets the stash first: stitching, paused, planned, kitted, kitting (then the rest, which take nothing). */
export const QUEUE_ORDER: readonly Status[] = ["active", "paused", "planned", "gathered", "kitting", "wish", "done"];
/** At most this many projects in focus (★, SPEC §15.77): only those being stitched. */
export const MAX_FOCUS = 3;

/** Well-known makers of kits and charts: the manufacturer field's list before one's own (SPEC §15.71). */
export const KIT_MAKERS = [
  "Dimensions", "Lanarte", "Vervaco", "Bucilla", "Mill Hill", "Bothy Threads", "Heritage Crafts", "Permin",
  "Чарівна Мить", "Абрис Арт", "Нова Слобода", "Tela Artis", "Затишні Хрестики", "ФрузелОк", "Сузір’я Єдинорога",
] as const;

/** The manufacturer field's choices: one's own (projects' makers, designs' designers) first, then the well-known. */
export function makerChoices(own: readonly (string | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of [...own, ...KIT_MAKERS]) {
    const v = m?.trim();
    if (!v || seen.has(v.toLocaleLowerCase())) continue;
    seen.add(v.toLocaleLowerCase());
    out.push(v);
  }
  return out;
}
/** In focus: starred and being stitched. */
export const inFocus = (p: Project) => !!p.starred && p.status === "active";

export type Source = "kit" | "stash";
/** Where a project's fabric comes from (fabric.from). */
export const fabricFrom = (p: Pick<Project, "fabric">) => p.fabric.from;
export const CATEGORIES = ["fabric", "floss", "beads"] as const;
export type Category = (typeof CATEGORIES)[number];

export interface ThreadNeed {
  /** The colour's id (`dmc:310`, `custom:…`). */
  ref: string;
  brand: string;
  code: string;
  name: string;
  hex: string;
  metres: number;
}
export interface BeadNeed {
  ref: string;
  brand: string;
  code: string;
  name: string;
  hex: string;
  beads: number;
  /** Beads per pack, when sold by count. */
  pack?: number;
}
export interface FabricNeed {
  base: "fabric" | "plastic" | "wood";
  count: number;
  /** What to cut (fabric) or the blank's size, cm. */
  w: number;
  h: number;
  /** The real fabric the pattern names (SPEC §15.69). */
  ref?: string;
  name?: string;
  /** The chart in stitches, and the margin (cm, 0 on a blank): a cut at another count is worked out from these (`cutAt`). */
  sw?: number;
  sh?: number;
  margin?: number;
}

/** What the pattern needs, as worked out when the project last read it. */
export interface Needs {
  threads: ThreadNeed[];
  beads: BeadNeed[];
  fabric: FabricNeed;
  /** Entered by hand (a project without a pattern in the app): never worked out again. */
  manual?: boolean;
  /** The pattern's crosses of every kind (SPEC §15.74) — its total to stitch. */
  stitches?: number;
}

/** A pattern file kept with a project: stored with the account's pictures (`img:…` — its content), counted in their room. */
export interface ProjectFile {
  id: string;
  name: string;
  /** Bytes. */
  size: number;
  /** The chart's stitches. */
  w: number;
  h: number;
}

/**
 * What a project is stitched on (SPEC §15.88, premobile §1.3) — one field: a real fabric (its name kept, so a fabric of
 * one's own that's deleted is still named), a stash piece (which *is* its fabric), any fabric of a count, or a plastic
 * or wooden base — from the kit, or got for this project alone.
 */
export interface ProjectFabric {
  /** Where it comes from (was sources.fabric): the kit; a stash piece (fabric only); got for this project alone (plastic, wood). */
  from: "kit" | "stash" | "own";
  /** Absent: fabric. */
  base?: "plastic" | "wood";
  /** A real fabric (catalogue or own) — fabric only. */
  ref?: string;
  /** Its name then (a deleted own fabric is still named). */
  name?: string;
  /** Stitches per inch (perInch: 12.5 = 25 ct over two). Absent: the pattern's. */
  count?: number;
  /** mm (LIMITS.thickness). Absent: the base's own (BASES[base].thickness) — never the pattern's once the base differs. */
  thickness?: number;
  /** The stash piece (was Project.piece) — from: "stash" only. */
  piece?: string;
  /** One-off (from: "own"): what it is — "heart blank 15 × 15 cm, ‹shop›". */
  label?: string;
  /** One-off: how far it got; absent = to get. */
  state?: "ordered" | "got";
}

/** A thing to get for this project that isn't floss, beads or fabric (premobile §2): text, ticked, maybe ordered. */
export interface CheckItem {
  /** `chk:` + 8 random [a-z0-9]. */
  id: string;
  /** Anything, ≤ NOTE length: "Mill Hill charm 12203 ×2", "frame 20 × 25". */
  text: string;
  done?: true;
  ordered?: true;
}
export const MAX_CHECKLIST = 200;

export interface Project {
  id: string;
  name: string;
  /** The pattern in the account; none for a kit or a paper chart not in the app (then `image` and hand-entered needs). */
  patternId?: string;
  /** The pattern file it was made from, kept as it came (SPEC §15.88) — not one of one's patterns. */
  file?: ProjectFile;
  /** What it's stitched on (SPEC §15.88): `{ from: "kit" }` = as its pattern says, from the kit. */
  fabric: ProjectFabric;
  /** Its photo (a picture of the account, `img:…`) — a project without a pattern. */
  image?: string;
  status: Status;
  /** Where each category comes from by default. `fabric` is only the mirror of `fabric.from` (LEGACY(premobile)). */
  sources: Record<Category, Source>;
  /** A colour taken otherwise than its category's default. */
  overrides: Record<string, Source>;
  /** On top of a kit's: metres of floss / beads from the stash, by colour. */
  extra: Record<string, number>;
  /** A colour stitched with another one of the stash instead (an equivalent, SPEC §15.78): the pattern's → the stash's. */
  subs?: Record<string, string>;
  /** Its place in the queue (smaller first); absent: when it was made. Those being stitched always come first. */
  rank?: number;
  /** Ordered for this project (SPEC §15.73): metres / beads of a colour that nobody earlier in the queue takes. */
  pins?: Record<string, number>;
  /** ★ in focus (SPEC §15.77): only while being stitched, at most `MAX_FOCUS`. */
  starred?: boolean;
  /** Who made the kit or the chart (SPEC §15.77): its own, first taken from the pattern's designer. */
  maker?: string;
  /** Crosses in all, typed — a project without a pattern (with one, the pattern's: `needs.stitches`). */
  stitches?: number;
  /** Its status changes, by day — started, paused, resumed, finished (the history's marks, the pace's pauses). */
  events?: { day: string; status: Status }[];
  /** Things to get for this project — a frame, a charm (premobile §2); order as added. */
  checklist?: CheckItem[];
  /** The kit's name (no longer asked: an old one is shown as a note). */
  kit?: string;
  note?: string;
  needs: Needs | null;
  /** When the needs were worked out: the pattern's last change then (ms). */
  needsAt?: number;
  created: number;
  started?: number;
  finished?: number;
}

export const PROJECT_PREFIX = "project:";
export const newProjectId = () => `${PROJECT_PREFIX}${Math.random().toString(36).slice(2, 10)}`;

/** A new project: of a pattern in the account, or (no `patternId`) of a kit or chart not in the app. */
export function newProject(patternId: string | undefined, name: string, now = Date.now()): Project {
  return { id: newProjectId(), name, ...(patternId ? { patternId } : {}), status: "wish", fabric: { from: "kit" }, sources: { fabric: "kit", floss: "kit", beads: "kit" }, overrides: {}, extra: {}, needs: null, created: now };
}

/** Floss and beads typed in by hand, with nothing worked out from a pattern. */
export const emptyNeeds = (): Needs => ({ threads: [], beads: [], fabric: { base: "fabric", count: 14, w: 0, h: 0 }, manual: true });

/** Where one colour comes from: its own switch, else its category's (one stitched with an equivalent: the stash). */
export const sourceOf = (p: Project, category: "floss" | "beads", ref: string): Source => (p.subs?.[ref] ? "stash" : (p.overrides[ref] ?? p.sources[category]));
/**
 * The project with what it keeps per colour (own switches, a kit's extra, pins, equivalents) only for colours it still
 * needs (SPEC §15.78): a pattern changed, a colour gone — an order pinned to it serves no one, so it's free again.
 */
export function keepNeeded(p: Project): Project {
  if (!p.needs) return p;
  const refs = new Set([...p.needs.threads, ...p.needs.beads].map((n) => n.ref));
  const only = <T>(r: Record<string, T> | undefined) => (r ? Object.fromEntries(Object.entries(r).filter(([k]) => refs.has(k))) : r);
  const next: Project = { ...p, overrides: only(p.overrides)!, extra: only(p.extra)! };
  const pins = only(p.pins), subs = only(p.subs);
  if (pins && Object.keys(pins).length) next.pins = pins;
  else delete next.pins;
  if (subs && Object.keys(subs).length) next.subs = subs;
  else delete next.subs;
  return next;
}

/** The stash colour a need takes: its equivalent when one stands in for it, else itself. */
export const supplyOf = (p: Project, ref: string): string => p.subs?.[ref] ?? ref;

/**
 * The pattern as it's stitched on the project's own fabric: another count or base — other sizes and other floss. The
 * thickness is the project's, else the base's own — the pattern's only while the base is the pattern's too.
 */
export function onFabric(pattern: Pattern, fabric: ProjectFabric | undefined): Pattern {
  if (!fabric || (!fabric.base && !fabric.ref && fabric.count === undefined && fabric.thickness === undefined)) return pattern;
  const rest = { ...pattern };
  delete rest.fabricRef;
  delete rest.thickness;
  const base = fabric.base ?? "fabric", thickness = fabric.thickness ?? (base !== (pattern.base ?? "fabric") ? undefined : pattern.thickness);
  return { ...rest, base, count: fabric.count ?? pattern.count, ...(thickness !== undefined ? { thickness } : {}), ...(fabric.ref && !fabric.base ? { fabricRef: { id: fabric.ref, name: fabric.name ?? "" } } : {}) };
}

/** What the pattern needs, from its shopping list (blends split into their threads, beads in their packs). */
export function needsOf(pattern: Pattern, list: ShoppingList): Needs {
  return needsFrom(pattern, list, patternStats(pattern).stitches);
}

/** The same, from the pattern's size and fabric and its count of stitches (a header has no layers to count). */
export function needsFrom(pattern: Pick<Pattern, "w" | "h" | "count" | "base" | "margin" | "fabricRef">, list: ShoppingList, stitches: number): Needs {
  const size = fabricSizes(pattern), round = (n: number) => Math.round(n * 10) / 10;
  return {
    stitches,
    threads: list.threads.map((l) => ({ ref: l.item.id, brand: l.item.brand, code: l.item.code, name: l.item.name, hex: l.item.hex, metres: round(l.metres) })),
    beads: list.beads.map((l) => ({ ref: l.item.id, brand: l.item.brand, code: l.item.code, name: l.item.name, hex: l.item.hex, beads: l.beads, ...(l.item.pack ? { pack: l.item.pack } : {}) })),
    fabric: { base: list.settings.base, count: list.settings.count, w: round(size.cut.w), h: round(size.cut.h), sw: pattern.w, sh: pattern.h, margin: list.settings.margin, ...(pattern.fabricRef ? { ref: pattern.fabricRef.id, name: pattern.fabricRef.name } : {}) },
  };
}

// ——— cleaning what's stored ———

const TEXT = 200;
const str = (v: unknown, max = TEXT) => (typeof v === "string" ? v.slice(0, max) : null);
const pos = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v < 1e7 ? v : null);
/** A time, ms since 1970 (up to the year 5000). */
const ms = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1e14 ? v : null);
const isSource = (v: unknown): v is Source => v === "kit" || v === "stash";
const REF = /^[\w:./+@~-]{1,120}$/;

function cleanNeeds(v: unknown): Needs | null {
  const n = v as Partial<Needs> | null;
  if (!n || !Array.isArray(n.threads) || !Array.isArray(n.beads) || !n.fabric || n.threads.length > 2000 || n.beads.length > 2000) return null;
  const colour = (x: Record<string, unknown>) => typeof x.ref === "string" && REF.test(x.ref) && typeof x.brand === "string" && typeof x.code === "string" && typeof x.name === "string" && typeof x.hex === "string" && /^#[0-9A-Fa-f]{6}$/.test(x.hex);
  const threads = (n.threads as unknown as Record<string, unknown>[]).filter((x) => x && colour(x) && pos(x.metres) !== null);
  const beads = (n.beads as unknown as Record<string, unknown>[]).filter((x) => x && colour(x) && pos(x.beads) !== null && (x.pack === undefined || pos(x.pack)));
  const f = n.fabric as unknown as Record<string, unknown>;
  if (!["fabric", "plastic", "wood"].includes(f.base as string) || !pos(f.count) || pos(f.w) === null || pos(f.h) === null) return null;
  return {
    threads: threads.map((x) => ({ ref: x.ref, brand: str(x.brand, 60), code: str(x.code, 40), name: str(x.name, 120), hex: x.hex, metres: x.metres }) as ThreadNeed),
    beads: beads.map((x) => ({ ref: x.ref, brand: str(x.brand, 60), code: str(x.code, 40), name: str(x.name, 120), hex: x.hex, beads: x.beads, ...(x.pack ? { pack: x.pack } : {}) }) as BeadNeed),
    fabric: { base: f.base as FabricNeed["base"], count: f.count as number, w: f.w as number, h: f.h as number, ...(typeof f.ref === "string" && f.ref.length <= 120 ? { ref: canonicalFabricId(f.ref) } : {}), ...(typeof f.name === "string" ? { name: f.name.slice(0, TEXT) } : {}), ...(pos(f.sw) !== null && pos(f.sh) !== null && pos(f.margin) !== null ? { sw: f.sw as number, sh: f.sh as number, margin: f.margin as number } : {}) },
    ...(n.manual === true ? { manual: true } : {}),
    ...(pos(n.stitches) ? { stitches: Math.round(n.stitches as number) } : {}),
  };
}

const record = <T>(v: unknown, ok: (x: unknown) => x is T, max = 2000): Record<string, T> | null => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const e = Object.entries(v as Record<string, unknown>);
  if (e.length > max || !e.every(([k, x]) => REF.test(k) && ok(x))) return null;
  return Object.fromEntries(e) as Record<string, T>;
};

function cleanFile(v: unknown): ProjectFile | undefined {
  const f = v as Partial<Record<keyof ProjectFile, unknown>> | null;
  if (!f || typeof f !== "object" || typeof f.id !== "string" || !/^img:[0-9a-f]{32}$/.test(f.id) || typeof f.name !== "string" || !f.name.trim() || !pos(f.size) || !pos(f.w) || !pos(f.h)) return undefined;
  return { id: f.id, name: f.name.trim().slice(0, TEXT), size: Math.round(f.size as number), w: Math.round(f.w as number), h: Math.round(f.h as number) };
}
const FROMS = ["kit", "stash", "own"] as const;
const isFrom = (v: unknown): v is ProjectFabric["from"] => (FROMS as readonly unknown[]).includes(v);

/**
 * What a project is stitched on, cleaned (premobile §4). Reads the old shape too: `sources.fabric` and `piece` fold in
 * (`legacy`), and a plastic or wooden base from the stash is a one-off (`own`). Anything invalid drops that field —
 * a project is never lost over its fabric.
 */
function cleanFabric(v: unknown, legacy: { from?: Source; piece?: unknown }, write?: Writing): ProjectFabric {
  const f = (v && typeof v === "object" && !Array.isArray(v) ? v : {}) as Record<string, unknown>;
  const base = f.base === "plastic" || f.base === "wood" ? f.base : undefined;
  let from: ProjectFabric["from"] = isFrom(f.from) ? f.from : (legacy.from ?? "kit");
  // plastic and wood are never from the stash; fabric (cloth) is never one's own — leftovers go through the stash
  if (base && from === "stash") from = "own";
  else if (!base && from === "own") from = "kit";
  const named = !base && typeof f.ref === "string" && REF.test(f.ref) && f.ref.startsWith("fabric:") && typeof f.name === "string";
  const piece = from === "stash" ? (typeof f.piece === "string" ? f.piece : legacy.piece) : undefined;
  const label = from === "own" && typeof f.label === "string" && f.label.trim() ? storedText(f.label, NAME, write && { prev: (write.prev?.fabric as Record<string, unknown> | undefined) ?? null }, "label") : "";
  const thickness = cleanSetting("thickness", f.thickness);
  return {
    from,
    ...(base ? { base } : {}),
    ...(named ? { ref: canonicalFabricId(f.ref as string), name: (f.name as string).slice(0, TEXT) } : {}),
    ...(typeof f.count === "number" && f.count >= 2 && f.count <= 80 ? { count: f.count } : {}),
    ...(thickness !== undefined ? { thickness } : {}),
    ...(typeof piece === "string" && REF.test(piece.replace(/^stash:/, "")) ? { piece } : {}),
    ...(label ? { label } : {}),
    ...(from === "own" && (f.state === "ordered" || f.state === "got") ? { state: f.state } : {}),
  };
}

const CHECK_ID = /^chk:[a-z0-9]{8}$/;
/** The checklist, cleaned: ≤ MAX_CHECKLIST, unique ids (the first wins), text trimmed and not empty, flags only `true`. */
function cleanChecklist(v: unknown, write?: Writing): CheckItem[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>(), out: CheckItem[] = [];
  const prev = (write?.prev?.checklist as { id?: unknown; text?: unknown }[] | undefined) ?? [];
  for (const x of v as Record<string, unknown>[]) {
    if (out.length >= MAX_CHECKLIST) break;
    if (!x || typeof x !== "object" || typeof x.id !== "string" || !CHECK_ID.test(x.id) || seen.has(x.id) || typeof x.text !== "string" || !x.text.trim()) continue;
    seen.add(x.id);
    const was = prev.find((q) => q?.id === x.id);
    out.push({ id: x.id, text: storedText(x.text, NOTE, write && { prev: was as Record<string, unknown> | undefined }, "text"), ...(x.done === true ? { done: true as const } : {}), ...(x.ordered === true && x.done !== true ? { ordered: true as const } : {}) });
  }
  return out;
}

/**
 * A stored project as a device reads it (premobile §4): one in the old shape — no `fabric.from` — comes as the new one
 * (`cleanProject`'s legacy read); one already in the new shape as it is. A device never meets a project without `fabric`.
 */
export function readProject(p: Project): Project {
  if (isFrom(p.fabric?.from)) return p;
  return cleanProject(p) ?? { ...p, fabric: { from: "kit" } };
}

const PROJECT_FIELDS = fields(
  "id", "name", "patternId", "file", "fabric", "image", "status", "sources", "overrides", "extra", "subs", "rank", "pins", "starred", "maker",
  "stitches", "events", "piece", "checklist", "kit", "note", "needs", "needsAt", "created", "started", "finished",
);

/** A project as stored, cleaned; null when it isn't one. Fields of a newer app are kept (B68 §7.5). */
export function cleanProject(v: unknown, write?: Writing): Project | null {
  const p = v as Record<string, unknown> | null;
  if (!p || typeof p !== "object" || typeof p.id !== "string" || !/^project:[a-z0-9]{4,24}$/.test(p.id)) return null;
  const name = typeof p.name === "string" ? storedText(p.name, NAME, write, "name") : null, patternId = p.patternId === undefined ? undefined : str(p.patternId, 80);
  const image = p.image === undefined ? undefined : typeof p.image === "string" && /^img:[a-z0-9]{8,64}$/.test(p.image) ? p.image : null;
  const s = p.sources as Record<string, unknown> | null;
  // the fabric's source may be missing: it's `fabric.from` now (an older dev tab still writes both)
  if (!name?.trim() || patternId === null || patternId === "" || image === null || !(STATUSES as readonly unknown[]).includes(p.status) || !s || !isSource(s.floss) || !isSource(s.beads)) return null;
  const overrides = record(p.overrides ?? {}, isSource), extra = record(p.extra ?? {}, (x): x is number => pos(x) !== null);
  const pins = p.pins === undefined ? {} : record(p.pins, (x): x is number => pos(x) !== null);
  const subs = p.subs === undefined ? {} : record(p.subs, (x): x is string => typeof x === "string" && REF.test(x));
  const rank = typeof p.rank === "number" && Number.isFinite(p.rank) ? { rank: p.rank } : {};
  const stitches = pos(p.stitches) ? { stitches: Math.round(p.stitches as number) } : {};
  const events = Array.isArray(p.events) ? (p.events as { day?: unknown; status?: unknown }[]).filter((e) => e && typeof e.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.day) && (STATUSES as readonly unknown[]).includes(e.status)).slice(-500) : [];
  const needs = p.needs === null || p.needs === undefined ? null : cleanNeeds(p.needs);
  const file = cleanFile(p.file), fabric = cleanFabric(p.fabric, { from: isSource(s.fabric) ? s.fabric : undefined, piece: p.piece }, write);
  const checklist = cleanChecklist(p.checklist, write);
  // an old shape with a piece: its needs may be of another fabric than the piece's — worked out again on the next open
  const redo = !isFrom((p.fabric as { from?: unknown } | null | undefined)?.from) && typeof p.piece === "string";
  const created = ms(p.created);
  if (!overrides || !extra || !pins || !subs || (p.needs && !needs) || created === null) return null;
  const opt = (k: "kit" | "note" | "maker") => (typeof p[k] === "string" && (p[k] as string).trim() ? { [k]: storedText(p[k] as string, k === "maker" ? NAME : NOTE, write, k) } : {});
  const time = (k: "needsAt" | "started" | "finished") => (ms(p[k]) ? { [k]: p[k] as number } : {});
  return keepUnknown(p, {
    id: p.id, name: name.trim(), ...(patternId ? { patternId } : {}), ...(image ? { image } : {}), ...(file ? { file } : {}), fabric, status: p.status as Status,
    // LEGACY(premobile): remove after the release that follows this one — the mirror of `fabric.from` and `fabric.piece`, so an older dev tab still reads them
    sources: { fabric: (fabric.from === "stash" ? "stash" : "kit") as Source, floss: s.floss as Source, beads: s.beads as Source },
    overrides, extra, ...(Object.keys(pins).length ? { pins } : {}), ...(Object.keys(subs).length ? { subs } : {}), ...rank, ...stitches,
    ...(p.starred === true ? { starred: true } : {}), ...(events.length ? { events: events as { day: string; status: Status }[] } : {}), ...(write && fabric.piece ? { piece: fabric.piece } : {}), // LEGACY(premobile): see sources
    ...(checklist.length ? { checklist } : {}), ...opt("kit"), ...opt("maker"), ...opt("note"), needs, ...(redo ? {} : time("needsAt")), created, ...time("started"), ...time("finished"),
  }, PROJECT_FIELDS);
}
