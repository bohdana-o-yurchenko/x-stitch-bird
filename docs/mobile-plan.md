# Mobile — the phone and tablet UI, and the app installed on Android (B69 / QW9)

> Written 2026-12-14 on `offline-first`. Replaces QW9's Step 0 (`archive/quick-wins-plan.md`). Nothing here is built yet.
> Order: **Stage 1** close the offline gaps → **Stage 2** the prerequisites → **Stage 3** the mobile UI and the Android
> app → **Stage 4** later (marking on the chart, "open with", iOS). Each stage is done when its checks are green.
> Decided 2026-12-14: no editor and no Patterns page on phones or tablets (app or browser); billing isn't needed
> before the mobile app; **no APK of our own** — the Android app is the one Chrome installs (WebAPK). Also decided
> 2026-12-14: the Shopping page is deleted; no blackout look; Hobby with strict release rules; taps only; the 600 px
> line (see "Decisions").

**Effort** as in BACKLOG: XS hours · S ~a day · M 2–4 days · L 1–2 weeks · XL several weeks.

---

## 0. What we're building — in one page

- **One app, two layouts.** Same core, stores, records engine, pattern protocol, sync, service worker, texts. Only the
  screens, the layout and the touch-sized parts are new. A phone browser and the installed Android app show **the
  same** mobile UI — the layout depends on the screen, never on "web or app".
- **Device classes**, decided by a media query before the first paint (no user-agent sniffing, no flip):

  | Class | Rule (CSS px) | UI | Editor |
  |---|---|---|---|
  | **phone** | shortest side < 600 | mobile | no |
  | **tablet** | shortest side ≥ 600, `pointer: coarse` | mobile (wider: two panes) | no |
  | **laptop** | everything else (today's `pointer: fine` ≥ 1024 and the rest) | today's desktop | yes |

  "Under ~10 inches" can't be measured in inches; Android's own split is 600 dp (phone / tablet), so we use it.
  The shortest side keeps a phone a phone when it's rotated. Phone and tablet differ only in layout width.
- **Mobile shows the stitching side:** Projects (progress, quick log, diary, needs, files), Stash (floss, beads,
  fabrics — each with its Shopping view), Stats, Account / This device, Help.
- **Mobile never shows the editor or the Patterns page.** Patterns reach a phone only through projects: a new
  project picks from the patterns already on the device (edited on a laptop, synced) — the picker, not the list. A
  project shows its pattern's picture, never "Edit the chart". An editor address opened on a phone → "Open this on a
  laptop" (no editor code loaded).
- **Android: the app Chrome installs** ("Install app" → a WebAPK). No APK of our own, no Play Store listing for now.
  It must install, work offline and look right as an app (icon, splash, status bar, no browser UI). iOS later.
- **Android 12 (API 31) and newer** must work. The installed app runs in Chrome, so what matters is the Chrome
  version, not Android's: current Chrome supports Android 10+, and updates through Play on Android 12. The real limit
  on old phones is speed and memory (2–4 GB RAM): big project pictures, the
  offline download, long lists — tested on such a phone, not only on a new one.
- **Offline first, same rules** as the web: saved on the device at once, synced behind; offline is shown by the
  existing sync status only (no special look — D2).
- **Files shared to the app** (Android share sheet) open a "Received" screen with the actions that fit the file.

### How the app gets onto Android

- **"Install app" in Chrome on Android** makes a **WebAPK**: Google builds a real Android package for the site on the
  fly. It has an icon, its own window, a place in the share sheet (`share_target`), Chrome's storage for the site, and
  updates with every deploy. Nothing for us to build, sign or publish.
- **Later, if a Play listing is wanted** (4.4): a Trusted Web Activity — the same app at runtime, packaged by us. Not
  now (2026-12-14).

| | WebAPK (chosen) | Capacitor (WebView + local bundle) | React Native |
|---|---|---|---|
| UI code | the same React DOM, kit, CSS — one mobile UI for web and app | the same, but a second build target (static export; the server shell; SW in a WebView differs) | **all new**: RN has no DOM or CSS — the kit, every screen, the chart renderer rewritten; plus the same mobile UI again for the small-screen web |
| Data / offline | the same IndexedDB, records engine, service worker | mostly the same | storage rewritten (SQLite / MMKV), sync re-wired; only `core/` TS reusable (after making it browser-free) |
| Google sign-in | works (it's Chrome) | **Google blocks OAuth in embedded WebViews** — native plugin | native SDK |
| Updates | every deploy | through the store (or live-update) | through the store (or OTA) |
| Share sheet → app | `share_target` in the manifest | intent filters | intent filters |
| "Open with…" (file manager) | no | yes | yes |
| Storage | Chrome's for the site; kept once `persist()` is granted; wiped by "Clear Chrome data" or uninstall | the app's own; gone on uninstall / "Clear storage" | the app's own |
| iOS later | not possible → a native shell then | same shell | same code |

**Why not React Native:** you asked for the mobile view to be the same in the app and in a phone browser — RN can't
give that: it would be a second mobile UI next to the web one, in a different component system, with the offline
layer rewritten. That's months for what the web app already does, and every feature after it built twice. It wins
only on native feel and iOS reach; neither is the goal now.

**Why the WebAPK over Capacitor:** same reuse, but no second build, sign-in works, updates ship with the site, nothing
to publish. Its weak points — no "Open with…", storage inside Chrome — are checked on a real phone (2.1). The inbox and
storage ports (Stage 2) stay shell-neutral, so a native shell can be added later without touching the screens.

---

## Guardrails (every stage)

- **No second data path.** Mobile screens use the same stores, hooks, `core/`, records engine (`useChange`, outbox),
  pattern protocol (`rev`, conflict dialog). If a screen needs logic a desktop component holds, move the logic out
  (2.3) — never copy it.
- **CLAUDE.md UI rules apply in full**: kit parts only, `Async` for every wait, busy → toast, no layout shift, kit motion
  only. Mobile parts that don't exist yet are **added to the kit** (2.4), with the kit's API conventions.
- **Consistent with the web and with itself**: same words (same message keys where the meaning is the same), same
  tokens, same icons, same order of actions, same toasts and Undo.
- **Stored data and `.xbird`**: nothing in Stages 1–3 changes their shape, except where marked ⚠ — those follow
  RELEASING.md (optional fields only) and are **asked first** (memory rule).
- Neon **dev branch only**; never production.
- Every new page / list head → an entry in `tests/e2e/layout.spec.ts`, now also in the phone and tablet projects.
- When a step is done: ✓ here with the commit hash; anything found goes to "Found while implementing" at the end.

- **For an implementing agent:** read `CLAUDE.md` and `AGENTS.md` first. One commit per item (`mobile S1 1.2: …`),
  only files you changed, no push / PR / `vercel` deploys. Stop processes only by PID you started; reuse a running
  server. Decisions below are taken — don't reopen them. **Approved stored changes:** the `meta` / `images`
  bookkeeping of 1.2 / 1.3 and the inbox database of 2.8 (all local, never synced); anything else that changes stored
  or synced shapes, `.xbird`, `SCHEMA`, `XBIRD_VERSION` or SQL: stop and ask.
- **Detail, then build.** Stages 2 and 3 are written at plan level. Before building an item, write its detail into
  this file under the item (files, functions / hooks, kit props, texts, tests) the way `archive/premobile-plan.md` §3 / §5 did,
  in the same commit as the code. No stop for approval — the decisions and guardrails here are the approval.
- **The person's checks** (1.0, 1.12, a real-phone pass in 3.8, the long-term storage part of 2.1) never block: build
  on, and list them in the final report.

---

## Stage 1 — offline gaps and bugs (before any mobile work) · L

A phone goes offline far more often than a laptop, and a blackout can last days. Everything here is a web bug today
and a data-loss bug on a phone.

| # | What | Where | Effort |
|---|---|---|---|
| 1.0 | **B70** — Vercel functions' region = Neon's (`eu-central-1`, Frankfurt → Vercel `fra1`). Dashboard check by **the person** (Vercel → Settings → Functions → Region). Not an agent task. | Vercel settings | XS |
| 1.2 ✓ `bba8319` | **Pattern deletes offline never reach the account** (`accountPatternApi.remove` called once). Pending deletes kept as a book in the owner database's `meta` store (`patternDb.ts` books, account-only like `accountList` — approved 2026-12-14), sent with the next sync / on reconnect; the pattern stays hidden locally meanwhile; a 404 counts as done. Keeps the pattern protocol (no move into the records engine). | `persistence/cloud/accountPatterns.ts`, `withAccount.remove`, `persistence/local/patternDb.ts` | S–M |
| 1.3 ✓ `62c17a2` | **Project files and photos need the network to be added.** Keep the blob in the existing `images` store (by its `img:` id — approved 2026-12-14; no new store), create the project / attach at once (shown from the local blob), upload behind with retry (on reconnect, as `accountPictures` does for patterns); the room check (`checkBytes`) still runs first; "Not saved" only if the upload finally fails. On a phone this is the camera → project photo path. | `editor/projects.ts` (`uploadProjectFile`, `uploadProjectPhoto`), `persistence/cloud/accountPictures.ts` | M |
| 1.4 ✓ (already there: QW5 — the account page offline shows the last reading, "Counted on this device · last checked ‹time›"; `room.spec`) | **The account's memory (room) offline**: the This device / account panel shows the last known usage offline, marked "as of ‹time›", instead of nothing. | `roomLedger.ts`, `persistence/cloud/usage.ts`, account UI | S |
| 1.5 ✓ `654365b` | Sync toasts (notices, Problems) in the editor too (it has no `PageToast`). | editor toast host | S |
| 1.6 ✓ `9c494b6` | "0 items couldn't be downloaded" shown with nothing failed. | install / backfill panel | XS |
| 1.7 ✓ `995948f` | Two devices ordering the same colour raise B2 noise (`stash.order` sets `orderedAt`) — make it silent. | `core/stash`, classify | XS–S |
| 1.8 ✓ `b089770` | Restore it brings back a project but not its progress days. | engine Problems → restore | S |
| 1.9 ✓ `402dc06` | A device offline > 90 days never gets a purged pattern tombstone: on its first pull after that, compare its account-pattern list with the server's and drop what the account no longer has (unless unsent changes → conflict dialog). | pull, `livePatterns.ts` | S |
| 1.10 ✓ `85c2e0b` | **Long offline, session expired.** Offline the app keeps working on the device; when back online with an expired session: changes stay queued, a sign-in overlay (not a banner), then they send. e2e for it. | session, outbox | S |
| 1.11 ✓ `5e17ac6` | **Storage that isn't cleared.** `persist()` is asked today (`meta.persistAsked`); make sure it's asked when installed (and on the first edit in a tab), show the answer in This device ("kept on this device" / "the browser may clear it — install the app"), and re-ask after install. | `core/sync/store.ts`, `install/InstallApp.tsx` | S |
| 1.13 ✓ `c401e69` | **Delete the Shopping page** (decided 2026-12-14): the page and its route (`BuyPage.tsx`, `BuyEntry`, `shopping` in `core/nav/pages.ts`, the `/projects/buy` redirect), its texts (en + uk), the e2e that open it (`layout`, `storage`, `prices`), perf "Ordering", the `LateOrders` `review` link. **Keep** `BuyLists` (a project's *To buy* tab) and `toBuy` in `core/projects/plan.ts`. A checklist item or a one-off base is then listed on its project only — update SPEC §15.101 / §15.104 / §15.88 where they say "on Shopping". | `ui/projects`, `core/nav`, `messages`, `tests` | S |
| 1.12 | **A real-phone offline pass** (not only Playwright on a laptop): Android Chrome, install, airplane mode, kill the app, reopen; every app page in both languages; a project change, a stash change, a photo — all synced after the network is back. Write the result here. | manual | S |

**Checks:** typecheck, lint, `pnpm test`; e2e `offline`, `sync`, `patternSync`, `patternDb`, `storage`, `room`,
`update`, `layout`; new e2e for 1.2 (delete offline → reconnect → gone on device B), 1.3 (photo offline → project
there at once → uploaded after reconnect), 1.10.

**Note:** Skew Protection is off (Hobby plan, B69 Stage 4). Installed apps on phones stay open for days and run an
old version until Reload — the RELEASING.md rules (optional fields, `SCHEMA`) must hold strictly (D6).

---

## Stage 2 — the prerequisites · L–XL

### 2.1 The installed app on a real Android phone · ✓ (the person, 2026-12-14)
- **Installs** from Chrome and **opens offline**. ✓
- Not yet known — checked after the build, never blocking: whether data is kept for long (`persisted()`, a week idle,
  an app or Chrome update; "Clear Chrome data" clears it — Help says so), the share sheet and the MIME types that
  arrive (2.8 accepts broadly and reads bytes, so it doesn't depend on them), sign-in inside the app (2.6), the
  Android 12 / low-end pass. These go into 3.8's real-device pass.

### 2.2 One rule for the device class · S · ✓ `4653cad`
> **Detail** (written at build). Files: `core/nav/formFactor.ts` — pure: `PHONE` / `TABLET` queries and `formFactorFrom(matches)`; phone = `(max-width: 599px)` **or** (`(max-height: 599px)` and `(pointer: coarse)`), tablet = coarse and both sides ≥ 600, else laptop (a short laptop window stays a laptop). `platform/formFactor.ts` — `formFactor()` (matchMedia), `watchFormFactor(cb)`, `FORM_BOOT_SCRIPT` (inlined in `<head>` next to the account mark: sets `<html data-form>` before the first paint and keeps it on `change`; CSS shows one shell with `html[data-form=…]`). `ui/hooks/useFormFactor.ts` — `useSyncExternalStore`. `core/nav/pages.ts` — `laptop: true` on editor, patterns, stitches, check, usage, access; `laptopOnly(id)`. `ui/mobile/OnLaptop.tsx` — kit `Placeholder` + link to Projects (texts `mobile.onLaptop*`, en + uk). `ui/app/AppRoot.tsx` — `AppPages` reads the class, renders `OnLaptop` for a laptop-only page on phone/tablet (the editor's code is behind `next/dynamic`, so it never loads), and keys the tree by class (a crossing remounts: dialogs close, stores keep the state). `ui/install/install.ts` — the `LAPTOP` gate is gone (every class may install); `InstallWords` says the Chrome-menu steps on phones (`install.chromiumPhone`). Tests: `core/nav/formFactor.test.ts` (599/600, rotated, coarse/fine), `core/nav/pages.test.ts` (laptop-only list), `ui/mobile/bundle.test.ts` (the editor is only ever imported dynamically).
- `core/nav` or `ui/app`: `formFactor()` — `"phone" | "tablet" | "laptop"` from `matchMedia` (2.1 table), and
  `useFormFactor()` (`useSyncExternalStore`, `change` listeners).
- The server shell (`AppShell`) is one copy for every address (B69 Stage 6 guardrail) — so it renders **both** shells'
  skeletons and CSS shows one (`@media` with the same rule; the query string lives in one place and is shared by CSS
  via a custom media or a generated class). The client tree (`AppPages`) reads `formFactor()` synchronously on its
  first render (`AppRoot` already renders pages only in the browser) → no flip.
- Crossing the line (a tablet split screen, a window resized) swaps the tree; state lives in stores, so nothing is lost;
  an open dialog closes.
- Pages mobile doesn't have (`editor`, `patterns`, `stitches`, `check`, `usage`, `access`) → a mobile "Open this on a
  laptop" screen (kit `Placeholder`, link to Projects). The editor's code is never loaded on phone/tablet (bundle
  check in a test).
- `install.ts`: the `LAPTOP` gate becomes "every class" (phones and tablets may install); the install texts per class.

### 2.3 Logic out of the desktop components · M–L · ✓ `20f0e8b`
> **Detail — the audit and what moved** (written at build; a pure move, no behaviour change, no desktop e2e touched). Each page's state, derived lists and handlers went to `use*.ts` / plain modules next to it; the page keeps layout and its own dialogs.
> | Page | Before | Now (both layouts use) |
> |---|---|---|
> | Projects | `ProjectsApp` held the list, search, grouping, view, focus, plan, `?new=`, creating a project | `projects/useProjectsList.ts` (over `useProjectsPage`) |
> | A project | `ProjectPage` held the project, plan, tab / fold, status change, finishing, photo; materials edits inline | `projects/useProjectPage.ts`; `projects/projectEdits.ts` (`setSource`, `flipSource`, `setSub`, `setExtra`, `saveNeeds`, `takeFromStash`) |
> | Stats | `StatsPage` worked out the year / month and figures | `projects/useStatsPage.ts` |
> | Floss / Beads | `ThreadsApp` held filters, sort, view, stash by colour, buy lists, picked colour, editing own colours | `threads/useInventoryPage.ts` |
> | Fabrics | `FabricsApp`, the same for fabrics | `fabrics/useFabricsPage.ts` |
> | Account | `AccountApp` held the user, usage reading, deleting the account | `account/useAccountPage.ts` |
> | New project (pattern picker) | search, "most in stash first", sorting inside the dialog | `projects/usePatternPicker.ts` (the dialog itself is shared: on a phone `Modal` becomes a `Sheet`, 2.4) |
>
> Already shared before: `useProjectsPage`, `useProgress` / `useProgressOf` / `useGuess`, `useChange` (`changes.ts`), `useStash`, `usePlan`, `useWants`, `queue.ts`, `orders.ts` (editor level). **Boundary:** `src/ui/mobile/boundary.test.ts` fails if a file in `src/ui/mobile/**` imports a desktop page component (anything in another `ui/` folder that isn't the kit, a hook / logic file or a layout-neutral common part). `OnLaptop` was made standalone for it.
Today some pages mix data, actions and layout in one `.tsx`. For each page that mobile shows, move what isn't layout
into hooks or plain modules that both layouts use:
- Audit, page by page (Projects, a project, Stats, Floss / Beads / Fabrics, Account, the New project
  pattern picker): list what a
  mobile screen would need that is inside a component (filters, sorting, derived lists, action handlers, `useChange`
  calls, dialogs' submit logic). Some is done already (`useProjectsPage`, `useProgress`, `changes.ts`).
- Move it to `use*.ts` next to the page (no JSX). Desktop components then only lay out. No behaviour change — the
  existing e2e stay green unchanged.
- Lint boundary: `src/ui/mobile/**` may import kit, `ui/common` parts that are layout-neutral, hooks (`use*.ts`),
  stores, `core`, `persistence`, `platform` — **not** desktop page components. A test or ESLint rule enforces it.

### 2.4 The kit, extended for touch · M · ✓ `85826a3`
> **Detail** (written at build). **Tokens** (`globals.css`): `--control-lg` 48, `--space-touch` 12, `--safe-top|right|bottom|left` (`env(safe-area-inset-*)`), `--screen-h` (`100vh`, `100dvh` where supported). **Viewport** (`app/[locale]/layout.tsx` `viewport`): `width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content`; `lg` text is 16 px (no zoom on focus). **`size="lg"`** (`ControlSize` = sm | md | lg): `Button`/`buttonClass`, `IconButton` (`size`), `TextField`, `SearchField`, `NumberField`, `Select`, `Combobox`, `DateField`, `Checkbox`/`Radio`/`Switch`, `ButtonGroup`/`Tabs`/`groupClass`, `Chip`, `Tag` (via `tagClass`), `Menu` (`size` → item height). The old "large" look of `SearchField lg` (the help's search) became the touch size too; `HelpSearch` keeps its width through its own class. **New kit parts:** `overlays.ts` — `pushOverlay` / `useBackClose(open, onClose)`: an overlay pushes one `history` entry (Next copies its `__NA` state into it), Android back pops the top overlay first, closing it from the UI takes its entry off again (only when it is still the current one — never after a navigation); `Sheet` (a `Modal` as a bottom / full-height sheet: `sheet` prop of `Modal`, `full`); `Drawer` (side panel: `open`, `onClose`, `label`, `closeLabel`; focus trap, Esc, back, kit `fadeIn/Out` + `slideIn`); `TopBar` (`title`, `menuLabel` + `onMenu` burger, `action`, `trailing`); `Stepper` (`value`, `onStep(±)`, `labels`, `min`, `max`, `unit`, `disabled`; 48 px buttons, `tabular-nums`). `common/widgets` `Modal` passes `sheet` on phone and tablet (same props — every dialog is shared). `common/ListRow` `size="lg"`: the whole row is the link. **Tests:** `kit/overlays.test.ts` (the stack, ignoring own `back()`, never `back()` after a navigation); e2e on phone + tablet: a dialog is a sheet and Android back closes it first (`mobile.spec`); `motion.test.ts` stays green (no new keyframes).
- Tokens: `--control-lg` 48 (Android's touch target; ≥ 44 for iOS), `--space-touch`, safe-area insets
  (`env(safe-area-inset-*)`), `100dvh`.
- `size?: "sm" | "md" | "lg"` on every control part (`Button`, `IconButton`, `TextField`, `SearchField`,
  `NumberField`, `Select`, `Checkbox`, `Switch`, `Radio`, `ButtonGroup`, `Chip`, `Tag`, `Menu` items, `DateField`).
  `lg` = mobile. No copies.
- New kit parts (added once, used by every mobile screen):
  - `Drawer` — the burger menu panel (from the side, focus trap, swipe / back to close, kit `slideIn/Back`).
  - `Sheet` — a bottom sheet (filters, actions, a short form); full-height variant replaces `Modal` on a phone.
    `common/widgets` `Modal` renders as `Sheet` on phone/tablet — same props, so dialogs are shared, not rewritten.
  - `TopBar` — burger, title, one primary action, the sync badge.
  - `ListRow` touch variant (`common/ListRow` `size="lg"`): whole row tappable, swipe actions optional (D5).
  - `Stepper` — the big −/+ for skeins and today's crosses (one-handed while stitching).
- Android **back** = close the top sheet / drawer / dialog first, then go back (`history` entries for open overlays).
- `viewport`: `width=device-width, viewport-fit=cover, interactive-widget=resizes-content` (the keyboard must not
  cover the field); no zoom-on-focus (inputs ≥ 16 px).
- `motion.test.ts` stays green: no new keyframes outside the kit.

### 2.5 Manifest and the app's identity · S · ✓ `58b54a4`
> **Detail** (written at build). `ui/install/manifest.ts`: `orientation: "any"`, `display_override: [standalone, minimal-ui]`, `categories`, `prefer_related_applications: false`; `share_target` comes with 2.8; **`screenshots`** (the real mobile screens) were added in 3.7 once Stage 3 existed. Icons: the maskable icon's bird sits inside the 80 % safe circle (checked by eye on the 512 px file: the wing tips are 176 px from the centre, the circle's radius 205). Splash: Android builds it from the icon and `background_color` (= `theme_color`, the terracotta `--bg`). The status bar colour already follows the theme (`ui/theme/appTheme.ts` keeps `<meta name="theme-color">`); there is no offline look to follow (D2). Test: `manifest.test.ts`.
- `orientation: "any"`, `display: "standalone"`, `display_override`, `screenshots` (phone + tablet: Chrome's richer
  install sheet), `categories`, `share_target` (2.8). `manifest.test.ts` updated.
- Icons: maskable checked on Android's round / squircle masks; the splash (Android 12 builds it from the icon and
  `background_color`).
- Theme colour follows the theme and the offline look (status bar colour).

### 2.6 Sign-in in the app · S · ✓ `82aaadc` (the device check is the person's)
> **Detail** (written at build). What can be made right without a phone: the email code needs no redirect (it signs in inside the app; the field is `autocomplete=one-time-code`). Google leaves the window and must come back into it: `ui/account/signInReturn.ts` makes the callback an address on this site, never the API or another origin (the app's scope is `/`, so Android returns it to the app, not a Chrome tab), and the manifest has `launch_handler: { client_mode: "navigate-existing" }` so a link into the app reuses its window. Tests: `signInReturn.test.ts`, `manifest.test.ts`. **To check on a real Android phone (listed in the final report):** Google sign-in from the installed app returns into the app; the email code works; the session survives killing and reopening the app.
Backlog prerequisite 7. Check Google and the email code work in the installed app and return into it (not into a
Chrome tab); fix redirects if not.

### 2.7 Billing — not now
Pro isn't sold yet, so nothing to build. The Chrome-installed app isn't a Play app, so Play's billing rules don't
apply to it; they would only with a Play listing (4.4).

### 2.8 The inbox — files shared to the app · M · ✓ `dd2bb7f`
> **Detail** (written at build). `core/inbox/inbox.ts` — the shared constants: database `xbird-inbox` / store `files` (keyed by entry id), `INBOX_MAX_AGE` (a day), the `accept` list for the manifest (`SHARE_ACCEPT`: the extensions **and** the broad MIME types, Android matches by MIME which is unreliable), `shareAction(locale)` = `/share?l=<locale>`, `receiveAddress(locale, id)`. **Manifest** (`ui/install/manifest.ts`): `share_target` = `POST /share`, `multipart/form-data`, field `files`. **Service workers** (`ui/install/serviceWorker.ts`, both scripts, one shared snippet `inboxScript()`): a `POST /share` is answered by the worker, offline too — the files go into `xbird-inbox` as one entry `{ id, at, files: [{ name, type, blob }] }` (never to the server), old entries (over a day) are swept, then a **303** to `/<locale>/receive?id=<id>`; a form that can't be read leads to `/receive` with no id (the screen says nothing arrived). `proxy.ts` leaves `/share` alone; `app/share/route.ts` is the fallback when no worker is in charge (a redirect to `/receive`, files never read). **Port** `platform/inbox.ts`: `take(id) → File[]` (reads the entry and deletes it), `sweep()`; a native shell fills the same database from an intent. **Told apart by bytes** (`platform/fileKind.ts`): `fileKind(file)` → `pattern` | `progress` | `picture` | `unknown` — a picture by its format bytes (`pictureFormat`), `%PDF` = a chart PDF (pattern), gzip = Хрестики progress, then the extension (`.oxs` `.xsd` `.xbird` `.json` pattern; `.opgz` `.pk_progress` progress), then the text (an `.xbird`'s JSON, an OXS `<chart`). Tests: `platform/fileKind.test.ts`, `platform/inbox.test.ts` (fake IndexedDB), `ui/install/serviceWorker.test.ts` (a share is stored, answered with the 303, swept), `manifest.test.ts`. The Received screen is 3.5.
Shape it once, shell-neutral:
- `manifest.share_target`: `POST /share`, `multipart/form-data`, files `accept`: `.oxs`, `.xsd`, `.xbird`, `.pdf`,
  `.opgz`, `.pk_progress`, images, **and** `application/octet-stream`, `application/xml`, `text/xml`,
  `application/pdf`, `image/*` (Android matches by MIME, which for these formats is unreliable; the app reads the
  bytes anyway).
- The service worker answers `POST /share` (offline too): the files go into a small database of its own,
  `xbird-inbox` (one store, `files`, keyed by entry id — approved 2026-12-14: transient, local, never synced; the
  service worker doesn't know whose database to open), then a 303 to `/{locale}/receive?id=…`. Never through the
  server.
- `platform/inbox.ts` — a port: `take(id) → File[]`; the service worker fills it, a future native shell from an intent.
- Each file is told apart **by its bytes** (as `readProgressFile` and `platform/pictures.ts` already do): pattern
  (`.oxs`, `.xsd`, `.xbird`, chart PDF), progress (`.opgz`, `.pk_progress`), picture, unknown.
- Inbox entries older than a day, or taken, are deleted.

### 2.9 Tests for phones and tablets · S · ✓ `17d2930`
> **Detail** (written at build). `playwright.config.ts`: projects `desktop` (1600 × 900, all specs but `mobile.spec`), `phone` (Pixel 7, 412 × 915, touch) and `tablet` (800 × 1280, touch) — the last two run `layout.spec` and `mobile.spec` only (`EVERY_SCREEN`). `layout.spec.ts` sets its laptop window per project (`beforeEach`), skips what is laptop-only on the others (the Patterns list head, the editor's menu test) and keeps everything else on all three; the account page's card skeletons are as tall as the cards at each width (`accountPage.module.css`: `.skelUsage` / `.skelPlan`). `formFactor.spec.ts` (desktop project, sets its own screens): the class on `<html>`, laptop-only pages, a window crossing the line. `core/nav/formFactor.test.ts`: 599 / 600, rotated, coarse / fine (done in 2.2). Chrome features used by the mobile UI, all in the Chrome an Android 12 phone gets: `dvh`, `interactive-widget`, `env(safe-area-inset-*)`, `share_target`, `matchMedia` `change`, `navigator.storage.persist`; anything newer gets a fallback that keeps the layout.
- `playwright.config`: projects `phone` (Pixel 7 emulation: 412×915, touch, `isMobile`) and `tablet` (~800×1280,
  touch); the desktop project stays default.
- `layout.spec.ts` runs every page in all three; a `mobile.spec.ts` for the mobile flows (Stage 3).
- A small test for `formFactor()` boundaries (599/600, rotated, coarse/fine).
- Web features used on mobile must exist in the Chrome an Android 12 phone gets (all of 2.4's — `dvh`,
  `interactive-widget`, safe-area insets, `share_target`, `getInstalledRelatedApps` — do); anything newer gets a
  fallback that keeps the layout (no shift).

### 2.10 The server pages on small screens · S · ✓ `c6b3ec4`
> **Detail** (written at build). The text pages already fit a phone (measured, not assumed): `mobile.spec` loads the landing page, Help (and a help page), Privacy and Support in both languages on the phone and tablet screens and fails on any sideways scroll or element past the edge. Help gets its page **"The app on your phone"** (`HELP_PAGES` `phone`, en + uk, same ids — `help.test.ts`): what's there and what isn't, installing from Chrome, offline, what is kept (and that *Clear Chrome data* clears the copy), sharing files to the app; the service worker saves it with the other help pages. The mobile shell's own pages come in 3.1.
Landing, Help, Privacy, Support are server pages — today desktop layouts. Make them responsive (they're text pages; a
CSS pass, no separate components). Help gets a "the app on your phone" page (what's there, what isn't, storage,
sharing files).

**Stage 2 checks:** typecheck, lint, `pnpm test`, e2e all three projects for `layout`; every existing desktop e2e
green unchanged (2.3 is a pure move).

---

## Stage 3 — the mobile UI and the Android app · XL

Folder: `src/ui/mobile/` — one screen per app page, plus `MobileShell`. Each screen: kit parts at `size="lg"`, hooks
from 2.3, `Async` for every wait, toasts for every action. Order = what a stitcher uses most.

### 3.0 The layouts at a glance (phone; tablet = the same with two panes where it says so)
- **Everywhere:** one column, a `TopBar` (☰ · the page's title · its one main action · the sync badge) and the `Drawer`
  for the pages. Controls 48 px (`size="lg"`). Dialogs open as full-height `Sheet`s, menus and filters as bottom
  `Sheet`s. Android back closes the top sheet first. Laptop layouts don't change.
- **Projects:** the groups as today (in progress · queue · finished), each project a large row — picture, name,
  percent, days left; ＋ in the bar → New project (a full-height sheet: pick a pattern on the device or a shared file).
  Tablet: the list on the left, the open project on the right.
- **A project:** the picture and status on top; the progress card with the **quick log** (`Stepper` for today's
  crosses, reachable with a thumb); then the same tabs as on the web stacked as sections — materials (floss, beads,
  fabric; kit / stash), *To get* (checklist, one-off base), *To buy*, the diary, files and photos (camera). Finish and
  the rest in the ⋯ menu. No "Edit the chart".
- **Floss / Beads / Fabrics:** search on top; the view switch (gallery · stash · shopping) under it; the brand / series
  tree and the filters move into a bottom sheet; a row per colour with a `Stepper` (skeins, packs, pieces). Tablet:
  the filters as a left pane.
- **Stats:** the month view, one chart per row, full width; hints on tap.
- **Account / This device:** one column of cards (sign-in, plan, room, devices, offline download, storage, version).
- **Received** (shared files): a list, one card per file with the actions that fit it.
- **Help, Landing, Privacy, Support:** the same pages, made responsive (2.10).
- **Not on mobile:** the editor, Patterns, Special stitches, reader checks, usage, access → "Open this on a laptop".

### 3.1 The shell · M · ✓ `0d0619c`
> **Detail** (written at build). **`ui/app/AppRoot.tsx`**: on phone / tablet the app's pages are drawn inside `MobileShell` (not `PagesShell`) **once the page has its mobile screen** (`AppRoot` `MOBILE` registry — empty at 3.1, filled by 3.2 – 3.5; a page without one keeps the pages' frame until then); laptop-only pages already say "Open this on a laptop" inside it. **`ui/mobile/MobileShell.tsx`**: the session / account warm-up as `PagesShell` does (`useSession`, `useWarmAccount`), the stitching mode, `PageGuard` (signed out → the sign-in dialog, a sheet), a full-height column — `TopBar` (☰ · the page's title, there from the first paint · a `BarAction` slot reserved at 48 px · `SyncStatus compact`), the scroller (`data-page-scroller`, so `keptScroll.ts` keeps each page's place), the `Drawer`, `PageToast`, `RoomDialogHost`, `SessionExpiredHost`; Android back closes the drawer first (kit `useBackClose`); the drawer closes on every navigation. **`ui/mobile/BarAction.tsx`**: a screen puts its one main action (＋) in the bar through a portal into the shell's slot. **`ui/mobile/MobileNav.tsx`** (in the drawer): the account (email, or Sign in), the pages — Projects, Floss, Beads, Fabrics, Stats, Account (`menu("tabs")` minus laptop-only; no Patterns, no editor, no Shopping) — each a 48 px row, the current one marked; the language (EN / UK, same page), the theme dots, This device (→ the Account page's card, 3.4), Help (the server page). **Tablet**: the same shell; lists and details side by side where a screen has them (3.2, 3.3). **Texts** `mobile.*` (en + uk). **Tests**: `layout.spec.ts` already runs every page on phone + tablet (CLS 0 — the bar's slot and title are there from the first paint); `mobile.spec.ts` — the drawer opens from ☰, goes to a page, the current page is marked, Android back closes it first, a language switch keeps the page; `boundary.test.ts` allows the neutral names the shell uses (`titles`, `mode`, `appTheme`, `useVisitor`).
- `TopBar` (☰, the page's title, its main action, sync badge) + `Drawer` (the pages: Projects, Floss, Beads, Fabrics,
  Stats, Account; language; theme; This device; Help). No Patterns, no editor, no Shopping page.
- Scroll positions kept per page (as `keptScroll.ts`); Android back closes overlays first.
- Tablet: the same shell; lists and details side by side (list | detail) where the width allows.
- `layout.spec.ts` entries.

### 3.2 Projects and a project · L · ✓ `1ee18fc`
> **Detail** (written at build). **Registry** `AppRoot` `MOBILE`: `projects`, `project`, `myStats`. **Hooks moved** for the boundary (a re-export keeps the laptop's imports): `projects/useProgress.ts` — `useProgress`, `useProgressOf`, `useGuess`, `useUsualPace`, `useProgressReady`, `percent`. **`ui/mobile/ProjectsScreen.tsx`** (over `useProjectsList`): search (`SearchField lg`), the groups of the laptop's page — stitching, paused, planned, kitted, kitting, wished-for, finished (folded in a `Disclosure`) — each project a `ListRow size="lg"` (picture, name, percent · days left · maker; the whole row is the link), ＋ in the bar (`BarAction`) opens the shared `NewProjectDialog` (a full-height sheet on a phone: `Modal` → `sheet`); `Async` with a row skeleton, `EmptyState`. **Tablet**: `ProjectsScreen selected` — the list on the left (38 %), `ProjectView embedded` on the right (`/projects/<id>` keeps the list). **`ui/mobile/ProjectView.tsx`** (over `useProjectPage`): back link (phone), picture (`Preview`), name, maker, status `Select lg` (`setStatus` — finishing asks first, as on a laptop) and the ⋯ (`ProjectMenu touch`: delete, link a pattern, photo, progress from a file); the **progress card** — bar, "x of y · p %", and for a project being stitched the **quick log**: a `Stepper` for today's crosses with a step of 1 / 10 / 50 / 100, each tap one `putProgress` through `useChange` (toast "+10 logged for today" with Undo, "−10 taken off today"); **To get** (`useExtras`: the one-off base and the checklist, a 48 px checkbox per item, *Ordered*, an add row); **Materials** (`Disclosure`, open when something is to get: the to-buy colours with metres / skeins or beads); the **diary** (last 7 days, the rest folded); a kit's **photo** from the camera (`<input capture="environment">` → `keepProjectPhoto`, kept at once and uploaded behind — 1.3). No "Edit the chart", no pattern page. **`ui/mobile/StatsScreen.tsx`** (over `useStatsPage`): the year `Select lg` (years + all time), the numbers as tiles, the months' chart at full width (`Bars`; a tap shows a bar's hint). **Charts fix** (BACKLOG §1, "hints cut by the chart's area"): a hint stays inside the chart — near a side it grows inward, below the point when it is tall; a tap sets it. Texts `projectsPage.*` (en + uk). **Tests**: `mobile.spec` — rows and groups, opening a project (a tablet keeps the list), the quick log's + / − with its toast and Undo, ＋ opens the sheet and back closes it, Stats; `layout.spec` — Projects' start is the search, the project with a base of its own and a checklist doesn't shift on phone / tablet; `boundary.test.ts`.
- Projects: groups as today (in progress, queue, finished), large rows with the picture, percent, days left.
- A project: progress card, **quick log** with `Stepper` (today's crosses, one hand), the diary (days), needs (what's
  in the stash, what to buy — the project's *To buy*), files and photos (camera via `<input capture>`; offline via 1.3), finish.
- New project: a full-height `Sheet`; its pattern picked from the patterns on the device (synced from a laptop) or
  from a shared file (3.5). A pattern the account has but the device doesn't yet → downloaded when picked (online),
  said when offline (as QW4). The pattern's picture shows on the project; no "Edit the chart", no pattern page.
- Stats: the month view, scaled.

### 3.3 Stash (with its Shopping views) · L · ✓ `3a02289`
> **Detail** (written at build). **Registry** `AppRoot` `MOBILE`: `threads`, `beads`, `fabrics`. **`ui/mobile/StashScreen.tsx`** (Floss and Beads, over `useInventoryPage`): search; the view `ButtonGroup lg` — Gallery · Stash · Shopping (Shopping only while stitching; it opens on the "to buy" filter, as the laptop's); **Filters** — brand and series `Select lg`, the colour families and the stash's filters (in my stash, to buy, on its way, set aside, free, used up) as `Chip lg` — in a bottom `Sheet` on a phone (the sheet's *Show* closes it; Android back does too), a left pane on a tablet; the list shows 60 colours and *Show more* (rows use `content-visibility: auto`); a row per colour: **Stash view** — a `Stepper` (skeins for floss; packs, beads or grams for beads, by `stepsFor`) → `stash.step` through `useStashStep` (`ui/stash/useShopActions.ts`): a toast "+1 skein — DMC 310" with Undo (`snapshot` of the entry); **Shopping view** — "To buy 3 skeins", *Ordered* and *Bought* (`getColour`), and for what is on its way *Received* (`receiveOrders`); Gallery — the colours, read-only. **`ui/mobile/FabricsScreen.tsx`** (over `useFabricsPage`): the same frame — maker / article / stash filters; the stash view's pieces with a − (a free piece out) and + (a cut chosen in a `Sheet`: `FABRIC_CUTS`), the shopping view's lacking projects, *Ordered* (`getFabric`) and *Received*. **Server frame** (`ui/app/AppShell.tsx`, `appShell.module.css`): the server draws both the laptop's bar and the phone's `TopBar` with the sync badge in its place, CSS shows one (`html[data-form]`) — so the app that takes over has the badge where the server put it; the bar keeps its right-hand slot at one height (`TopBar` `trailing`). **Tests**: `mobile.spec` — the stash view's + with its toast, the server's copy and Undo; the Shopping view's Ordered → on its way → Received; Filters as a sheet / pane, Beads and Fabrics; `layout.spec` (phone + tablet): the three pages and the sync slot don't move.
- Floss / Beads / Fabrics: search at the top, filters in a `Sheet`, a row per colour with `Stepper` for skeins;
  gallery / stash / shopping views via `ButtonGroup` as on the web (same rules as QW2: the view sets the controls,
  filters filter). The Shopping view: tap to mark ordered / bought, Undo.

### 3.4 Account and This device · S · ✓ `88525f8`
> **Detail** (written at build). **Registry** `AppRoot` `MOBILE`: `account`. **Moves for the boundary** (no behaviour change): `account/DeleteAccountDialog.tsx`, `account/UsageCards.tsx` (`UsageCard`, `PlanCard`) out of `AccountApp.tsx`; `account/useSignOut.ts` — signing out of a page: the account's patterns leave the browser, the session ends, cached keys and the engine go; changes still waiting are asked about first (*Wait for sync* / *Sign out anyway*). **`ui/mobile/AccountScreen.tsx`** (over `useAccountPage`): one column of cards — **Signed in as** (email, name, member since) with **Sign out** (48 px); **the room** (`UsageCard`: the last reading, "Counted on this device · last checked ‹time›" offline — 1.4) and **the plan**; **This device** (`DeviceSection`: installed or not, the install steps for the browser's class, the copy saved for offline, whether the browser keeps it — 1.11; `#device`, reached from the drawer); **Version** (`APP_VERSION`); **Delete account** (the shared dialog, a sheet, the email typed to confirm). Offline download choices (D4: a phone asks before downloading pictures) stay in the sync badge's panel in the bar (`pictures-ask`). **Found on the way** (`editor/room.ts`): a reading kept before the pattern database's books were loaded was overwritten by that load, so the room didn't show on a fast connection — `read()` now waits for the books first. **Tests**: `mobile.spec` — the cards, the version, the touch-sized buttons, Delete as a sheet closed by back, This device from the drawer; `layout.spec` phone + tablet: `/en/account` doesn't shift (the cards' skeletons are as tall as the cards at each width).
> **Fix to 3.3's server frame:** the phone's bar the server draws has an empty badge-sized place, not a second `SyncStatus` (two `data-testid="sync-status"` in the page broke a desktop e2e before the app took over).
Sign in / out, plan, room (1.4), devices, the download for offline (D4 of B69: phones ask before downloading pictures),
storage state (1.11), install (in a browser) / app version (in the app).

### 3.5 Received files (the share sheet) · M · ✓ `46aa8c9`
> **Detail** (written at build). **Page** `receive` (`core/nav/pages.ts`, stitching's, no menu; title `mobile.receivedTitle`; `layout.spec` entry) — the share target's landing `/<locale>/receive?id=<id>`; `AppRoot` draws it in the phone's frame (a laptop shows it in its own). **`ui/mobile/useReceived.ts`**: `take(id)` from the inbox (2.8) **once** — a second ask (a remount, StrictMode) shares the first's answer, since taking deletes the entry — and each file told apart by its bytes (`fileKind`). **`ui/mobile/ReceivedScreen.tsx`**: a card per file (name, kind tag) with what fits it: **pattern** — *New project from it* (the shared `NewProjectDialog` with the new props `file` / `progress`: a pattern file in hand is read and attached as if picked — a full-height sheet) and *Attach to a project* (a `Sheet` of the projects without a pattern → `attachPatternFile` in `projects/projectEdits.ts`: read to count, kept on the device at once and sent behind, its picture and colours the project's; no room → the room dialog's words); **progress** — what it holds ("12 days stitched, 3 400 crosses"), *Import into a project…* (`useImportProgress` now takes a file in hand) and *New project from it* (the dialog with its days and name); **picture** — *Add as a project photo* (a project without a pattern: `keepProjectPhoto`, kept at once and uploaded behind — 1.3); **unknown** — said, nothing else. An empty or already-taken inbox: "Nothing has arrived" with the way to Projects. Offline works: the inbox is on the device, what is made follows the usual sync. Texts `mobile.*` (en + uk). **Tests**: `mobile.spec` — an `.oxs`, a picture and a CSV shared: three cards with their kinds, the new project made from the `.oxs` (the file kept in the account), the entry taken once, a picture added as a photo; `layout.spec`: `/en/receive` doesn't shift on any screen; `boundary.test.ts`.
`/receive?id=` — a mobile screen (the hook shared with a desktop one, if laptops ever get "open with"). Per file:
- **Pattern** (`.oxs`, `.xsd`, `.xbird`, chart PDF): *New project from it* · *Attach to a project* (a project
  without a pattern). The pattern is saved like any project's pattern (synced; on a laptop it's in Patterns).
- **Progress** (`.opgz`, `.pk_progress`): *Import into a project…* (pick one; the existing import, SPEC §15.81) ·
  *New project from it* when it carries its pattern.
- **Picture**: *Add as a project photo* (pick the project).
- **Unknown / unreadable**: said, nothing else. Several files: a list, each with its actions.
- Works offline (the inbox is local; account saving follows the usual sync).

### 3.6 Offline on mobile · XS · ✓ `41f44c6`
> **Detail** (written at build). Nothing new to draw (D2): offline is the sync badge in the bar (`SyncStatus compact` in the `TopBar`), and the once-per-tab "You're offline…" / "Back online" toasts of QW1 / 1.5 are the same `PageToast` in the phone's frame. **Checked and pinned** (`editor/sync/engine.test.ts` "offline on a phone"): while the browser says offline the engine asks nothing and sets no timer to try again — it wakes on `online` / when the tab is shown, so a phone left offline burns no battery; while online-but-failing the wait doubles from one second and is capped at five minutes (`backoff`, ±20 %); the picture downloads and the room's reading likewise wait for `online`. The end-to-end "offline → a change → online → synced" on a phone is in 3.8's `mobile.spec`.
- No special look (D2, 2026-12-14): the sync badge in the `TopBar` says it, as on the web; the once-per-tab offline note
  as QW1.
- While offline: no background retries that burn battery (backoff already in the engine — check it, cap it).

### 3.7 The installed app on Android · S · ✓ `dff4381`
> **Detail** (written at build). **Install**: Chrome's own prompt where it is offered (the *Install* button in This device), else the steps for the class — on a phone or tablet *Tap the browser menu ⋮ ▸ Install app (or Add to Home screen)* (`install.chromiumPhone`, 2.2), and a browser that can't install says so per class (`install.notHerePhone`: "Chrome on Android can"). **In the app's own window** no install offer is drawn (`DeviceSection` shows "Opened as the app." and now the **version**, `install.versionHere`), and there are no "open in the app" links anywhere (none were ever made); the Account screen has its Version card (3.4). **Install sheet**: the manifest lists **three real screenshots** (`public/screenshots/phone-projects.png`, `phone-stash.png` — 824 × 1830, `form_factor: narrow`; `tablet-projects.png` — 2560 × 1600, `wide`) with per-language captions (`install.shot*`), made of the real mobile screens with sample data by `SHOTS=1 pnpm exec playwright test shots --project=desktop` (`tests/e2e/shots.spec.ts`, skipped otherwise); `manifest.test.ts` checks each file exists with the size the manifest says. **Help**: "The app on your phone" (2.10) covers installing, what is kept (*Clear Chrome data* clears the copy), and sharing files. **Tests**: `mobile.spec` — the phone's install steps in a tab, the manifest's orientation / screenshots / share target and the screenshots' files, the version in the app's window; `manifest.test.ts`.
- The install from the page (QW6's This device) for phones: Chrome's prompt where it's offered; else the steps (⋮ ▸
  Install app). The texts per class.
- In the app: no browser-only things (no "install" offers, no "open in the app" links); the version in This device.
- Help: "the app on Android" (from 2.10) — what's kept on the phone, that "Clear Chrome data" clears it too, sharing
  files to it.

### 3.8 Before calling it done · M · ✓ `e2b8485` (the real-device pass is the person's)
> **Detail** (written at build). Every mobile screen is in `layout.spec.ts` on phone and tablet (CLS ≤ 0.01): Projects, a project (base + checklist), Stats and a month, Floss, Beads, Fabrics, Account, Received. `mobile.spec.ts` has every flow of the list: the quick log's − / + with Undo (3.2), the skein − / + with Undo and the Shopping view's Ordered → Received (3.3), a new project from a shared `.oxs` (3.5), a progress file into a project (3.8), offline → change → online → synced (3.8), back closing a sheet first (2.4, 3.2). SPEC §15.105 written. The real-device pass is the person's — the list is in the final report.
- Every mobile screen in `layout.spec.ts` (phone + tablet), CLS 0.
- `mobile.spec.ts`: quick log, skein −/+ with Undo, mark ordered, new project from a shared `.oxs` (POST to `/share`
  in the test), progress file into a project, offline → change → online → synced, back button closes a sheet first.
- Real-device pass (as 1.12) on an Android 12 phone and a current one, the app installed from Chrome: install,
  looks like an app (2.1 list), offline days (simulated), share from Files and Telegram, rotate, split screen, low
  storage.
- SPEC: a §15.x for the mobile UI, the share target, the Android app.

---

## Stage 4 — later (each needs a go)

- **4.1 Marking stitches on the chart** (cells done, like Pattern Keeper) · L — ⚠ new project data (marked cells,
  synced). Progress today is crosses per day; marking is a new model → ask first, optional fields, its own plan.
- **4.2 "Open with…" from a file manager** · M — needs an APK of our own (4.4): a small native activity (intent filters
  by extension / MIME) feeding the same inbox (2.8).
- **4.3 iOS** · L — no TWA and no share target in Safari PWAs → a native shell (Capacitor) using the same inbox and
  storage ports; App Store rules for payments.
- **4.4 A Play Store app** · S–M — a Trusted Web Activity (Bubblewrap): the same app at runtime, our package and
  signing key, `assetlinks.json`, a listing. Then: Play Billing rules for Pro (B62), and the double install (the
  Chrome app + the Play app: two icons, one data — `related_applications` + `prefer_related_applications`,
  `getInstalledRelatedApps()` to hide "Install"; uninstalling one may offer to clear the shared data).
- **4.5 `core/` usable outside the web app** (backlog prerequisite 3) — only for a native shell that stops running the
  web app as is.

---

## Order and effort

| Stage | Effort | Before the release of mobile? |
|---|---|---|
| 1 Offline gaps | L | yes, all |
| 2.1 real-phone spike | S | yes, first in Stage 2 |
| 2.2–2.5, 2.9 class, logic out, kit, manifest, tests | L–XL | yes |
| 2.6 sign-in, 2.8 inbox, 2.10 server pages | M | yes |
| 3.1–3.4 shell and screens | L–XL | yes |
| 3.5 received files | M | yes (it's what makes it an app) |
| 3.6 offline on mobile | XS | yes |
| 3.7 the installed app on Android | S | yes |
| 3.8 tests, SPEC | M | yes |
| 4.x | — | no |

### Before Stage 3 — from BACKLOG (checked 2026-12-14)

Mobile screens are built on the projects / stash / shopping model; these change that model or those screens, so they
go first (or are decided first):

| Item | Why before mobile | When |
|---|---|---|
| ~~**The fabric / project rework + B57 + B58**~~ — ✓ done 2026-12-14 (`docs/archive/premobile-plan.md`, P1–P4 and the legacy cleanup; migrations squashed to `011_records`) | changes the project model, the project page and Shopping — the main mobile screens | done |
| ~~**The Shopping page decision**~~ — ✓ decided 2026-12-14: **delete** (Stage 1, 1.13) | the mobile drawer listed Shopping | done |
| **Chart hints cut by the chart's area** (BACKLOG §1) | the Stats charts are shown on mobile; fix once, and the hints need tap (no hover on touch) | Stage 2 (with 2.4) |
| **B67** projects and the stash by real use | so Stage 3 isn't built on screens about to change | alongside Stages 1–2 |
| **B70** functions in the database's region | every sync request pays the distance twice — worse on mobile networks | Stage 1, 1.0 (the person) |
| **B7** `.xbird` / `.oxs` opened from the computer (`file_handlers`) | not required, but it's the desktop side of the inbox (2.8): same receive hook, cheap together | optional, with 2.8 |

Not prerequisites: B62 billing (decided: not needed), BACKLOG §5's "core/ outside the web app" (not needed — the
installed app runs the web app), B9 preferences in the account (nice on a second device, not required), B66 birds
(`EmptyState` works without them), 019, the editor items (B8, B12–B31: the editor isn't on mobile).

---

## Decisions (taken 2026-12-14)

- **D1:** the app Chrome installs (WebAPK); no APK of our own, no React Native. Reopened only if 2.1 finds the storage
  isn't kept.
- **D2 — no blackout look.** Offline is said by the sync status only.
- ~~**D5 — taps only**, no swipe actions on rows.~~ Superseded 2026-12-15 by `docs/mobile-parity-plan.md` §3
  (gestures everywhere, each with a visible equivalent; bottom bar instead of the drawer).
- **D6 — Hobby, strict release rules.** No Skew Protection: every release keeps stored changes additive (RELEASING.md,
  optional fields, `SCHEMA`); an old open copy meeting a newer schema stops and asks for an update (as today).
- **D7 — the 600 px line:** shortest side < 600 = phone; ≥ 600 with `pointer: coarse` = tablet.
- **Shopping page — deleted** (1.13). Shopping lives in a project's *To buy* and the Floss / Beads / Fabrics Shopping
  views.
- **1.2 / 1.3 local bookkeeping** in the existing `meta` / `images` stores — approved.

### The person's (never blocking the build)
- **1.0 (B70)** — the Vercel region (dashboard). **1.12** and the real-device pass of **3.8** — a real Android phone,
  including what 2.1 left open (data kept for long, the share sheet, sign-in in the app, Android 12).

## Found while implementing

- 1.4 was already in place (QW5): the account page offline shows the last reading, "Counted on this device · last checked ‹time›".
- 1.8 keeps the project's days as an optional `days` on the `deletedElsewhere` notice in the local Problems store (never synced, additive; an older copy simply restores without days).
- 1.9 has no e2e: the test server model has no purge horizon / `reset`; covered by unit tests (`engine.test.ts`, `patternRows.test.ts`). To check on a device left alone 90+ days.
- `flows.spec.ts` "Floss: the whole catalogue…" counted rows with a non-retrying `count()` and failed when run with the rest in parallel; now `expect.poll` (a test race, not an app bug).

- **Open on purpose / small**: the Account screen has no list of the account's *devices* (the plan's 3.4 names it) — the sync badge's panel shows the other devices by name where they changed something, and there is no list endpoint worth a screen yet. The Received screen's progress file offers *New project from it* with its days and name, not its pattern (a progress file carries no chart). Fabrics' Shopping view orders the first lacking project's cut; the laptop's per-project buttons are richer. The stats' *finished / in progress / colours* lists are not on the phone's Stats (the numbers and the months' chart are).
- **Bugs found and fixed on the way**: `editor/room.ts` lost the account's space reading when it arrived before the pattern database's books loaded (the room didn't show on a fast connection); the charts' hints were cut by the chart's area (BACKLOG §1) — now kept inside, and a tap shows them; the server's frame drew two sync badges (fixed: a place-holder).
- **Flaky under a full parallel run, green alone** (not caused by this work; seen since Stage 1): `offline.spec` "going offline is said once…" and "installed, signed in: every pattern is downloaded…", `sync.spec` "Keep theirs on a colour to buy…". `flows.spec` Floss count was a non-retrying `count()` (fixed with `expect.poll`).
- **Stage 2 / 3 decisions in code** worth knowing: the app's pages move into the phone's frame one at a time through `AppRoot`'s `MOBILE` registry (a page without a screen keeps the pages' frame); `Modal` is a sheet on phone / tablet by default (same props); the boundary test (`src/ui/mobile/boundary.test.ts`) lists the neutral names allowed from other folders — extend it deliberately.
