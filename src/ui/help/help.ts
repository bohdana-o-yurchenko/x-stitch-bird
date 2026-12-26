import type { InventoryView } from "@/core/catalog/inventoryView";

/**
 * The help pages (`/[locale]/help`, docs/archive/HELP-PLAN.md): designing — one page per step of making a pattern —
 * then stitching, then the app; each a list of questions as one would ask them. Question ids are anchors (`/uk/help/draw#replace-in-selection`): the "?"
 * links in the app and the tips point at them, so **an id never changes once released** — add new ones instead.
 *
 * Answer text is plain, with three marks: `**Name**` — a button or menu item as the app names it; `` `K` `` — a key;
 * `[text](page#id)` — another question (same language). Both languages have the same pages and ids (help.test.ts).
 */
interface HelpQuestion {
  id: string;
  q: string;
  /** 1–5 short bullets. */
  a: string[];
  /** A screenshot of the place, `public/help/<locale>/<id>.png`, cropped to it (scripts/help-shots.mjs). */
  shot?: boolean;
}

interface HelpGroup {
  title: string;
  qs: HelpQuestion[];
}

export interface HelpPage {
  id: string;
  title: string;
  /** One line under the title. */
  intro: string;
  groups: HelpGroup[];
}

export interface HelpTexts {
  title: string;
  intro: string;
  search: string;
  noMatch: string;
  contents: string;
  onThisPage: string;
  next: string;
  /** The parts' headings, in the list of pages and on the index. */
  parts: Record<HelpPart, string>;
  pages: HelpPage[];
}

type HelpLocale = "en" | "uk";
export const helpLocale = (locale: string): HelpLocale => (locale === "uk" ? "uk" : "en");

/** The pages: designing in the order a pattern is made, then stitching, then the app. */
export const HELP_PAGES = ["start", "import", "key", "draw", "check", "fix", "export", "patterns", "floss", "projects", "project", "stash", "stats", "app", "offline"] as const;
type HelpPageId = (typeof HELP_PAGES)[number];

/** The pages in parts: the designer's, the stitcher's, everyone's. */
export const HELP_PARTS = {
  design: ["start", "import", "key", "draw", "check", "fix", "export", "patterns", "floss"],
  stitch: ["projects", "project", "stash", "stats"],
  everyone: ["app", "offline"],
} as const satisfies Record<string, readonly HelpPageId[]>;
export type HelpPart = keyof typeof HELP_PARTS;

/** Link to a question: `helpHref("uk", "draw#replace-in-selection")`. */
export const helpHref = (locale: string, to: string) => {
  const [page, id] = to.split("#");
  return `/${helpLocale(locale)}/help/${page}${id ? `#${id}` : ""}`;
};

/** The question about a list of materials as it is open: the catalogue, one's stash (stitching), what to order. */
export function listHelp(kind: "thread" | "bead" | "fabric", view: InventoryView, stitching: boolean): string {
  if (stitching && view === "shopping") return "stash#ordering";
  if (stitching && view === "compact") return { thread: "stash#amounts", bead: "stash#bead-amounts", fabric: "stash#fabric-pieces" }[kind];
  return kind === "fabric" ? "floss#fabric-catalogue" : "floss#catalogue";
}

type Inline = { t: "text" | "ui" | "key"; s: string } | { t: "link"; s: string; to: string };

/** `**Name**`, `` `K` `` and `[text](page#id)` into pieces to render. */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*(.+?)\*\*|`(.+?)`|\[(.+?)\]\(([a-z]+(?:#[a-z0-9-]+)?)\)/g;
  let at = 0;
  for (let m: RegExpExecArray | null; (m = re.exec(text)); ) {
    if (m.index > at) out.push({ t: "text", s: text.slice(at, m.index) });
    if (m[1] !== undefined) out.push({ t: "ui", s: m[1] });
    else if (m[2] !== undefined) out.push({ t: "key", s: m[2] });
    else out.push({ t: "link", s: m[3]!, to: m[4]! });
    at = re.lastIndex;
  }
  if (at < text.length) out.push({ t: "text", s: text.slice(at) });
  return out;
}

/** Every question with its page, for search and checks. */
export function allQuestions(texts: HelpTexts) {
  return texts.pages.flatMap((p) => p.groups.flatMap((g) => g.qs.map((q) => ({ page: p.id, pageTitle: p.title, ...q }))));
}
