import type { HeaderMenu } from "@/editor/store/editorStore";

export type Step = { id: string; targets: string[]; menu?: HeaderMenu; reveal?: string[]; tip?: boolean; link?: string };

/**
 * Tours (SPEC §9.8). `intro` is the quick start for a перенабір; the others are feature tips shown once, right after
 * the feature is first used (`pendingTip`). `targets` are `data-guide` names to highlight (`menu:<id>` = a menu
 * option); `reveal` holds a header menu (`menu`, Pattern ▾ unless said) open on those submenus; `link`: a page of the app
 * the card offers to open in a new tab. Texts: `guide.<step id>.title`, `.points.{1,2,…}`, optional `.tip`.
 */
export const TOURS: Record<string, Step[]> = {
  intro: [
    { id: "welcome", targets: [] },
    { id: "create", targets: ["menu", "menu:newBlank", "menu:newFromOxs", "menu:newFromPdf"], reveal: ["new"], tip: true },
    { id: "key", targets: ["add-key", "side-references"], tip: true },
    { id: "trace", targets: ["side-references"], tip: true },
    { id: "autofill", targets: ["tool-autofill"], tip: true },
    { id: "views", targets: ["views"] },
    { id: "tools", targets: ["toolbar", "override", "shortcuts"], tip: true },
    { id: "save", targets: ["saved", "menu:download"], reveal: [] },
    { id: "versions", targets: ["side-versions"] },
    { id: "finish", targets: ["side-info", "menu", "menu:export", "menu:pdfChart", "menu:oxs"], reveal: [] },
    { id: "check", targets: ["menu:page-check"], menu: "pages", reveal: [], link: "/check" },
    { id: "done", targets: [] },
  ],
  underlay: [{ id: "underlayTip", targets: ["underlay-edit"] }],
  reference: [
    { id: "referenceTip", targets: ["ref-window"] },
    { id: "referenceMarks", targets: ["ref-marker", "ref-done"] },
  ],
  // signed out, the first time a thread or bead of your own is being made (SPEC §15.39)
  ownColours: [{ id: "ownColoursTip", targets: ["own-colour"] }],
  // the first time an entry is being added to the key: symbols, and drawing your own
  keyEntry: [{ id: "keySymbolTip", targets: ["symbol-quick", "symbol-draw"] }],
  // the first time Autofill is picked: what it needs, lining up, and that it isn't perfect
  autofill: [
    { id: "autofillPrepare", targets: ["add-key", "tool-autofill"], tip: true },
    { id: "autofillAlign", targets: ["underlay-edit"] },
    { id: "autofillHonest", targets: ["tool-autofill"] },
  ],
  // after the first .oxs export (SPEC §15.51): will your app read it?
  oxsCheck: [{ id: "oxsCheckTip", targets: ["menu:page-check"], menu: "pages", reveal: [], link: "/check?file=oxs" }],
  // the first time Autofill shows what it found: the bar's buttons
  autofillReview: [
    { id: "autofillReview", targets: ["match-bar"] },
    { id: "autofillPreview", targets: ["match-view", "match-peek"] },
  ],
};
