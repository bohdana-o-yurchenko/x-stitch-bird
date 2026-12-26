import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

// Levels from docs/ARCHITECTURE.md §2 — a level may only import from the levels listed for it.
const levels = {
  core: ["core"],
  persistence: ["core", "persistence"],
  platform: ["core", "platform"],
  render: ["core", "render"],
  workers: ["core", "workers"],
  editor: ["core", "render", "persistence", "platform", "workers", "editor"],
  ui: ["editor", "render", "core", "platform", "i18n", "ui"],
  i18n: ["i18n"],
  // server-only: sign-in, database, object storage — imported by the app's API routes, never by the browser code
  server: ["core", "server"],
  app: ["ui", "i18n", "server", "app"],
};

// B68 R2 / §20: browser storage only through the key registry (core/storageKey.ts), and no key spelled out elsewhere
const storageKeyLiterals = [
  { selector: "Literal[value=/^(stitchwork|xbird)\\./]", message: "Storage keys are names in core/storageKey.ts (storageKey, local, session) — not spelled out (B68 R2)." },
  { selector: "TemplateElement[value.raw=/^(stitchwork|xbird)\\./]", message: "Storage keys are names in core/storageKey.ts (storageKey, local, session) — not spelled out (B68 R2)." },
];

// B68 R5: the old name only where it's still read — the files' names (brand.ts), the storage keys (storageKey.ts)
const oldName = [
  { selector: "Literal[value=/stitchwork/i]", message: "The app is xbird: the old name only in core/formats/brand.ts and core/storageKey.ts (B68 R5)." },
  { selector: "TemplateElement[value.raw=/stitchwork/i]", message: "The app is xbird: the old name only in core/formats/brand.ts and core/storageKey.ts (B68 R5)." },
];

const noStorage = { group: ["@/persistence/*", "**/persistence/*"], message: "UI talks to the editor, not to storage." };
const dumbView = "A view is dumb: props in, callbacks out (docs/archive/stage0-thin-views-plan.md).";

/** Components that still take a value from `@/editor/*` themselves, each with why. No new ones. */
const editorImporters = [
  "src/ui/common/DeviceSection.tsx", // the sync panel's row for this device: its label
  "src/ui/common/RoomDialog.tsx", // the "no room" dialog, with the checks its callers import from it
  "src/ui/home/PagesShell.tsx", // the pages' frame: starts the shared library
  "src/ui/mobile/ProjectsScreen.tsx", // phone screen: reads the projects store again on "Try again"
  "src/ui/mobile/ReceivedScreen.tsx", // phone screen: saves what another app shared
  "src/ui/nav/StartPage.tsx", // reads the last known access to pick the first page
];

const frameworkImports = ["react", "react-dom", "react/*", "next", "next/*", "next-intl", "next-intl/*", "zustand/react"];

const storageProps = ["localStorage", "sessionStorage"].map((property) => ({ object: "window", property, message: "Use local / session from core/storageKey.ts (B68 §20)." }));
/** Dates and numbers shown are written in one place: the page's language, English read the British way ("15 Dec 2026"). */
const localeFormats = [
  ...["toLocaleString", "toLocaleDateString", "toLocaleTimeString"].map((property) => ({ property, message: "Use formatDate / formatNumber (src/ui/kit/format.ts, or useFormat in the app)." })),
  ...["DateTimeFormat", "NumberFormat", "RelativeTimeFormat"].map((property) => ({ object: "Intl", property, message: "Use formatDate / formatNumber / formatAgo (src/ui/kit/format.ts)." })),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      "import/resolver": { typescript: { alwaysTryTypes: true } },
      "boundaries/elements": Object.keys(levels).map((type) => ({ type, pattern: `src/${type}` })),
      "boundaries/files": [{ pattern: "**/*.test.ts", category: "test" }],
    },
    rules: {
      "boundaries/dependencies": [
        2,
        {
          default: "disallow",
          policies: Object.entries(levels).map(([from, to]) => ({
            from: { element: { type: from } },
            allow: { to: { element: { types: to } } },
          })),
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/*.test.ts", "**/*.test.tsx", "src/core/storageKey.ts"],
    rules: {
      "no-restricted-globals": ["error", ...["localStorage", "sessionStorage"].map((name) => ({ name, message: "Use local / session from core/storageKey.ts: every key is registered there with its class (B68 §20)." }))],
      "no-restricted-properties": ["error", ...storageProps, ...localeFormats],
      "no-restricted-syntax": ["error", ...storageKeyLiterals, ...oldName],
    },
  },
  {
    // the one place dates and numbers are written for people
    files: ["src/ui/kit/format.ts"],
    rules: { "no-restricted-properties": ["error", ...storageProps] },
  },
  {
    // the files' old name, still read
    files: ["src/core/formats/brand.ts"],
    rules: { "no-restricted-syntax": ["error", ...storageKeyLiterals] },
  },
  {
    // the domain, drawing and application levels stay framework-free
    files: ["src/{core,render,editor,persistence,platform,workers}/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ group: frameworkImports, message: "This level must not depend on React/Next (ARCHITECTURE §2)." }] }],
    },
  },
  {
    files: ["src/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [noStorage] }],
    },
  },
  {
    // B64: the kit is plain — React, its CSS and the tokens; texts and data come in as props
    files: ["src/ui/kit/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ group: ["@/*", "../*", "next", "next/*", "next-intl", "next-intl/*", "zustand", "zustand/*"], message: "The kit takes only React, its own files and the design tokens (B64)." }] }],
    },
  },
  {
    // B64: one part for each kind of thing — these come from src/ui/kit, not built by hand
    files: ["src/ui/**/*.tsx"],
    ignores: ["src/ui/kit/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...["select", "table", "details", "datalist"].map((el) => ({ selector: `JSXOpeningElement[name.name="${el}"]`, message: `Use the kit's part instead of a raw <${el}> (src/ui/kit, B64).` })),
        ...["checkbox", "radio", "search", "number", "date", "datetime-local", "month", "week"].map((type) => ({ selector: `JSXOpeningElement[name.name="input"] > JSXAttribute[name.name="type"][value.value="${type}"]`, message: `Use the kit's Checkbox / Switch / Radio / SearchField / NumberField / DateField instead of <input type="${type}"> (B64).` })),
        ...["switch", "menu", "tablist", "tree", "combobox"].map((role) => ({ selector: `JSXAttribute[name.name="role"][value.value="${role}"]`, message: `role="${role}" is the kit's (Switch, Menu, Tabs, Tree, Combobox, ButtonGroup — B64).` })),
        ...storageKeyLiterals,
        ...oldName,
      ],
    },
  },
  {
    // refactor 9.2: a component that isn't a view takes values from the editor through a hook
    files: ["src/ui/**/*.tsx"],
    ignores: ["src/ui/kit/**", "src/ui/**/*View.tsx", "**/*.test.tsx", ...editorImporters],
    rules: {
      "no-restricted-imports": ["error", { patterns: [noStorage, { group: ["@/editor/*"], allowTypeImports: true, message: "A component asks the editor through a hook (use*.ts beside it), docs/refactor-plan.md 9.2." }] }],
    },
  },
  {
    // Stage 0: a view is dumb — props in, callbacks out (docs/archive/stage0-thin-views-plan.md)
    files: ["src/ui/**/*View.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [{ name: "@/i18n/navigation", importNames: ["useRouter", "usePathname", "redirect"], message: dumbView }],
          patterns: [
            noStorage,
            {
              group: ["@/editor/*", "@/platform/*", "**/changes", "**/PageToast", "**/use[A-Z]*", "!**/kit/**", "!**/useFormat"],
              allowTypeImports: true,
              message: dumbView,
            },
            // the editor's hooks, the mode, and connected parts: given to the view as props. `?*` leaves the side
            // panel's frame (side/Section.tsx) out, as layers.test.ts does
            { group: ["**/hooks/editor", "**/account/mode", "**/RoomDialog", "**/?*Section", "**/?*App"], caseSensitive: true, allowTypeImports: true, message: dumbView },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts", "index.html", "playwright-report/**", "test-results/**",
    // worktrees and skills; the redesign canvas's saved files (not ours, not in git)
    ".claude/**", "docs/redesign-canvas/**"]),
]);

export default eslintConfig;
