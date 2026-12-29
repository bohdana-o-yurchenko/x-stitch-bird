import type { RoomCheck } from "@/core/access/room";
import { createStore } from "zustand/vanilla";
import type { PdfContent } from "@/core/formats/pdfChart/content";
import type { ChartRead } from "@/core/formats/pdfChart/read";
import type { PkReport } from "@/core/formats/pdf/patternKeeper";
import type { Fragment } from "@/core/pattern/fragment";
import type { ChartGroup } from "@/core/pattern/groups";
import type { Palette } from "@/core/pattern/palette";
import { createPattern } from "@/core/pattern/createPattern";
import type { KeyIndex, PartialKindId, PartialStitch, Pattern, Point, Rect, Segment, CustomColor, Knot } from "@/core/pattern/types";
import type { MirrorMode } from "@/core/transform/mirror";
import type { ChartView } from "@/render/chart";
import type { ChartScene, PickerHighlight, Viewport } from "@/render/ChartRenderer";
import type { AccountCopy, RefWindowData } from "@/persistence/ports";
import type { Handle, UnderlayData } from "@/core/underlay/underlay";
import type { ChecksState } from "../checks/checks";
import type { LiveRole } from "../live/LiveSync";
import type { MatchState } from "../matching/matching";

/** A .xbird of a pattern one already has (SPEC §15.43): it replaces one's own, comes in as a new one, or not at all. */
export type SamePatternChoice = { kind: "replace" } | { kind: "new"; name: string } | null;

/** Colours of an .oxs that match no brand here (SPEC §15.52): kept as one's own threads, or put in the project's own palette; null: don't open. */
export type UnmatchedChoice = "own" | "project" | null;

export type ToolId = "pencil" | "line" | "rect" | "filledRect" | "fill" | "eraser" | "picker" | "pan" | "select" | "magicWand" | "partial" | "autofill";

export interface Toast {
  id: number;
  key: string;
  values?: Record<string, string | number>;
  /** What was asked for didn't work: it is red and stays until it is closed. */
  bad?: boolean;
}

/** Dialogs the UI should show; the editor asks, the UI renders (ARCHITECTURE §5). */
export type DialogRequest =
  | { type: "deleteEntry"; index: KeyIndex; count: number }
  | { type: "newPattern" }
  | { type: "resize" }
  | { type: "straighten" }
  | { type: "changelog"; since?: string | null }
  | { type: "imageImport"; image: HTMLImageElement }
  | { type: "goToCell" }
  | { type: "mirrorFromCentre" }
  | { type: "extendCanvas" }
  | { type: "replaceKey" }
  | { type: "print" }
  /** Special stitches of the pattern: which are on, one's own drawn or changed (SPEC §15.58). */
  | { type: "specials" }
  | { type: "dropChoice"; file: File }
  /** Signed in, a photo that doesn't fit in the account's room for photos (SPEC §15.35). */
  | { type: "room"; check: Extract<RoomCheck, { ok: false }>; local: boolean }
  /** A photo above LARGE_PHOTO_PX: use it as it is (it may freeze the app for a moment), or not. */
  | { type: "largePhoto"; w: number; h: number; answer: (use: boolean) => void }
  | { type: "pdfPage"; source: string; pages: number; name: string; to: "underlay" | "window"; answer: (page: number | null) => void }
  | { type: "fileChoice" }
  | { type: "pdfPatternIntro" }
  | { type: "pdfUnreadable"; name: string; file: File }
  | { type: "pdfChart"; file: File; content: PdfContent; read: ChartRead }
  | { type: "samePattern"; name: string; age: "older" | "newer" | "other"; answer: (choice: SamePatternChoice) => void }
  | { type: "unmatchedColours"; count: number; answer: (choice: UnmatchedChoice) => void }
  | { type: "patternKeeper"; issues: PkReport["issues"] }
  | { type: "textFallback"; ext: string; text: string }
  /** Signed out, before another pattern replaces one with work in it: download, sign in, or replace. */
  | { type: "keepPattern"; then: { command: string; args?: unknown } }
  /** Changed here and elsewhere since the same revision (SPEC §15.34): which version to go on with. `mineAt`: when it was changed here (ms). */
  | { type: "liveConflict"; theirs: AccountCopy; mineAt?: number };

export interface Overlay {
  hover: { x: number; y: number; size: number } | null;
  pickerHighlight: PickerHighlight | null;
  preview: { cells: number[]; key: KeyIndex } | null;
  partialPreview: { cell: number; stitch: PartialStitch } | null;
  knotPreview: { point: Point; key: KeyIndex } | null;
  /** Lines a press would add (a special stitch under the pointer, its mirror images too). */
  linePreview: { lines: Segment[]; key: KeyIndex } | null;
  chain: { last: Point; hover: Point | null; key: KeyIndex } | null;
  hoverPoint: Point | null;
  marquee: Rect | null;
  /** Backstitch the eraser would delete on press (SPEC §6.2). */
  eraseHighlight: Segment[] | null;
  /** Knots and beads between cells the eraser would delete on press. */
  eraseKnots: Knot[] | null;
}

export interface FloatingContent {
  fragment: Fragment;
  at: Point;
  /** A small pattern + palette for drawing the fragment while it floats. */
  preview: { pattern: Pattern; palette: Palette };
}

/** The header's menus: Pattern ▾ (with Export ▸), ☰. */
/** `pages`: the menu that holds the pages — 👤 signed in, ☰ signed out. */
export type HeaderMenu = "pattern" | "app" | "pages";

export interface EditorState {
  doc: Pattern;
  docRevision: number;
  keyRevision: number;
  palette: Palette;
  /** Chart symbols this device can draw. */
  symbols: string[];
  ready: boolean;
  /** Come from outside the editor to start a pattern (SPEC §15.37): only the steps show till it's in. */
  arriving: boolean;

  tool: ToolId;
  momentaryTool: ToolId | null;
  activeEntry: KeyIndex;
  partialKind: PartialKindId;
  view: ChartView;
  brush: number;
  /** Quarter turns clockwise (0–3) a special stitch is placed with (SPEC §15.58): the toolbar's ↺ ↻ and R. */
  specialTurn: number;
  override: boolean;
  mirror: MirrorMode;
  panelCollapsed: boolean;
  viewport: Viewport;

  overlay: Overlay;
  hoverCell: Point | null;
  selection: { mask: Uint8Array; bounds: Rect } | null;
  floating: FloatingContent | null;
  flash: { cell: number; until: number } | null;
  /** A button moved the view: the chart draws the way there (never saved). */
  glide: ChartScene["glide"];

  canUndo: boolean;
  canRedo: boolean;
  savedAt: number | null;
  /** Saving to the saved patterns (and the account, signed in): under way, done, or the account didn't get it. */
  /** `full`: saved in this browser only — the account has its most patterns (SPEC §15.35). */
  saveState: "saving" | "saved" | "offline" | "full" | "tooBig" | null;
  /** Your own threads and beads in the account (SPEC §15.28); null signed out, or not loaded yet. */
  inventory: CustomColor[] | null;
  /** The session has been checked (signed in or not): the account's patterns can be asked for. */
  accountKnown: boolean;
  /** The sign-in dialog is open (from the header, or "Sign in to keep it"). */
  signInOpen: boolean;
  /** Side-panel sections shown below the key, in no particular order (SPEC §15.32; editor/panelSections). */
  panelSections: string[];
  /** The one unfolded section; null when all are folded. */
  openSection: string | null;
  /** The keyboard shortcuts list, opened from ☰. */
  shortcutsOpen: boolean;
  /** Toolbar groups hidden in ☰ ▸ Toolbar (remembered in this browser; editor/toolbarPrefs). */
  toolbarHide: { shapes: boolean };
  dialog: DialogRequest | null;
  /** The add/edit key entry form, docked in the side panel so the chart and references stay visible. */
  keyForm: { edit?: KeyIndex; duplicate?: KeyIndex; seq: number } | null;
  toasts: Toast[];
  references: RefWindowData[];
  underlay: UnderlayData | null;
  underlayImage: HTMLImageElement | null;
  /** The guide holds one of the header menus open on these item ids (submenus first); null = none held. */
  menuReveal: { menu: HeaderMenu; path: string[] } | null;
  /** The tour on screen (SPEC §9.8): "intro" or a feature tip; null = none. */
  guide: string | null;
  /** A feature tip to show once nothing else is in the way (each tip appears only the first time). */
  pendingTip: string | null;
  /** Tip of the day's card (SPEC §15.60): open by itself (`auto`, today's tip) or from ☰ (`menu`). */
  tipCard: "auto" | "menu" | null;
  /** The zoomed-in edit frame of the underlay, in canvas px, once the user has resized it (SPEC §15.15). */
  underlayFrame: Rect | null;
  /** The side or corner of the edit frame under the pointer (or being dragged): drawn highlighted. */
  underlayHot: Exclude<Handle, "inside"> | null;
  /** Fade every key entry except the active one (SPEC §15.16). */
  highlight: boolean;
  /** Kinds of stitches not drawn for now — view only; the picker and eraser leave them alone (SPEC §15.16). */
  hiddenGroups: ChartGroup[];
  hasClipboard: boolean;
  /** The last run of the chart checks (SPEC §15.4); null = not run or closed. */
  checks: ChecksState | null;
  /** Symbol matching (SPEC §15.11): picking a block or reviewing its proposals; null = off. */
  match: MatchState | null;
  /** How Autofill's proposals are shown: colour + symbols, or symbols only; null = as the main view. */
  matchView: "both" | "symbols" | null;
  /** The proposals hidden for a moment (held down), to see the photo under them. */
  matchPeek: boolean;
  /** Who is signed in (SPEC §15.23); null = nobody — everything stays in this browser. */
  account: { id: string; email: string; name?: string } | null;
  /** The open pattern in other windows or devices (SPEC §15.34): this window's part, how many others; `nudge` counts tries to edit while following. */
  live: { role: LiveRole; others: number; nudge?: number };
  /** A PDF page behind the chart is being drawn (SPEC §15.41). */
  underlayPageBusy?: boolean;
  /** Bumped when versions arrive from elsewhere (the Versions list reads again). */
  versionsRevision: number;
  /**
   * `docRevision` once editing has paused (SETTLE_MS): what's worked out from the whole pattern (totals, the kinds of
   * stitches in it, the stitched shading of photo windows) follows this, never each step of a stroke.
   */
  settledRevision: number;
}

export const emptyOverlay: Overlay = { hover: null, pickerHighlight: null, preview: null, partialPreview: null, knotPreview: null, linePreview: null, chain: null, hoverPoint: null, marquee: null, eraseHighlight: null, eraseKnots: null };

export const createEditorStore = () =>
  createStore<EditorState>()(() => ({
    doc: createPattern(60, 60),
    docRevision: 0,
    keyRevision: 0,
    palette: [],
    symbols: [],
    ready: false,
    arriving: false,
    tool: "pencil",
    momentaryTool: null,
    activeEntry: 0,
    partialKind: "quarter",
    view: "both",
    brush: 1,
    specialTurn: 0,
    override: false,
    mirror: "off",
    panelCollapsed: false,
    viewport: { zoom: 12, offX: 40, offY: 40 },
    overlay: emptyOverlay,
    hoverCell: null,
    selection: null,
    floating: null,
    flash: null,
    glide: null,
    canUndo: false,
    canRedo: false,
    savedAt: null,
    saveState: null,
    shortcutsOpen: false,
    panelSections: ["totals"],
    openSection: "totals",
    signInOpen: false,
    accountKnown: false,
    inventory: null,
    toolbarHide: { shapes: false },
    dialog: null,
    keyForm: null,
    toasts: [],
    references: [],
    underlay: null,
    underlayImage: null,
    highlight: false,
    hiddenGroups: [],
    underlayFrame: null,
    underlayHot: null,
    guide: null,
    pendingTip: null,
    tipCard: null,
    menuReveal: null,
    hasClipboard: false,
    checks: null,
    match: null,
    matchView: null,
    matchPeek: false,
    account: null,
    live: { role: "off", others: 0 },
    versionsRevision: 0,
    settledRevision: 0,
  }));

export type EditorStore = ReturnType<typeof createEditorStore>;
