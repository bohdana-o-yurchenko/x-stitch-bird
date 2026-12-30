# Empty and error states (30 Dec 2026, from the code)

**Goal:** every empty or error place is covered, and the storks are seen wherever there is room for one.

Paths are under `src/ui/`. Messages are the `en` ones. Nothing was run in the browser.
Not covered: toasts, form field errors, confirm dialogs, `/dev/*`.

**Rules for the rework** (DESIGN.md "The stork on pages"): a whole page = large, the bird and its thing; a panel, dialog, list = small, the thing alone; one per page; never in a row or a button.
Storks by `art`: `empty` nest · `noMatch` frog (large: only its eyes, when a page's own list is emptied) · `offline` candle · `failed` needle · `gone` feather · `done` tea · `choose` ducklings · `signIn` key · `mail`, `laptop`, `gift` (large only).

## 1. To do

Nothing on the laptop: what was approved on 31 Dec ([Idea-empty-states](https://claude.ai/artifact/HNP3ifJXvPpSUHwEbndVRe#artboard-Idea-empty-states)) is built, in §3. The phone is put off (§5).

## 2. Stays as it is

A stork here would stand in a row, repeat what is beside it, be the second on the page, or be too much for it.

| Place | Message | Why it stays | File |
|---|---|---|---|
| Project: materials, a category | No colours yet. | one group of several, its button beside it | `projects/MaterialsView.tsx:116` |
| Project: extras (laptop, phone) | Anything this project needs besides floss and fabric… | a hint for the field under it | `projects/ExtrasView.tsx:101`, `mobile/ProjectScreen.tsx:163` |
| Phone project: to buy | Nothing to buy. | the fold's tag already says "all there" | `mobile/ProjectScreen.tsx:100` |
| Fabric panel: similar fabrics | No other fabric looks like it yet. | one part of a full card | `fabrics/FabricPanelView.tsx:39` |
| Stats page: finished | Nothing finished in this time. | the graph's place has the stork | `projects/PeriodStatsView.tsx:73` |
| Dialog: special stitch editor | Drag on the grid to add the first stitch. | says what to do, the grid is beside it | `dialogs/key-entry/SpecialEditor.tsx:174` |
| Dialog: PDF page picker | The previews can’t be shown, but any page can still be picked. | the pages are still there to pick | `dialogs/PdfPageView.tsx:26` |
| Device section (sync panel, phone account) | Couldn’t save the app for offline + Try again | a line of a card | `common/DeviceSection.tsx:49` |
| Sync panel: pictures download | backfill failed + Try again | a line of a panel | `common/SyncPanelView.tsx:154` |
| Admin: account row | Couldn’t save — try again | beside the button | `admin/AccountRow.tsx:49` |
| Stash row: meter | the `unread` text | in a row | `stash/StockRow.tsx:100` |
| Colour / stitch / fabric card: designs (was A6) | Not in any of my designs yet. | a picture there would be too much for the page | `common/UsesList.tsx:29` |
| Colour / fabric card: projects (was A7) | Not in any of my projects yet. | the same | `stash/StashSectionView.tsx:85,102` |
| Side panel: reference windows (was A4) | A photo, scan or PDF… in a window | cancelled 31 Dec | `side/ReferencesPanelView.tsx:17` |
| Dialog: import stash file (was B1) | Nothing in this file could be read… | cancelled 31 Dec | `stash/StashFileView.tsx:62` |
| Dialog: no design in a PDF (was B2) | No design could be read | cancelled 31 Dec | `dialogs/simple/pdfNotices.tsx:61` |
| Dialog: straighten (was B3) | none: it closes silently when the photo can’t be loaded | cancelled 31 Dec, stays as it is | `dialogs/useStraighten.ts:30` |

## 3. Done: has a stork

| Place | Message | Cause | Size | File |
|---|---|---|---|---|
| Home page | No designs yet / Your designs couldn’t be read. | empty / failed | large | `home/HomeView.tsx:37` |
| Home list | Nothing matches | search | large | `home/HomeView.tsx:70` |
| Projects page (laptop, phone) | No projects yet / Projects can’t be reached | empty / offline | large (phone error too) | `projects/ProjectsApp.tsx:40`, `mobile/ProjectsScreen.tsx:40` |
| Projects list | Nothing matches | search | large (a tablet’s list: small) | `projects/ProjectsApp.tsx:85`, `mobile/ProjectsScreen.tsx:42` |
| Phone split view | Pick a project to open it here | none picked | small | `mobile/ProjectsScreen.tsx:54` |
| Project page | This project isn’t in your account. / can’t be reached | gone / offline | large | `projects/ProjectPage.tsx:42`, `mobile/ProjectScreen.tsx:40` |
| Project materials tab | Its design is no longer in your account / materials can’t be worked out / unread | gone, unread, offline | small | `projects/ProjectPage.tsx:77` |
| Project materials | All there — nothing to buy | covered | large | `projects/MaterialsView.tsx:93` |
| Ordering view | Nothing to order | covered | large | `stash/OrderingView.tsx:38` |
| Stats page | Projects can’t be reached | offline | small | `projects/StatsPage.tsx:30` |
| Design picker (new / link project) | Couldn’t read your designs / Nothing matches / no designs yet | failed / search / empty | small | `projects/DesignPickView.tsx:43` |
| Substitute dialog | Nothing matches | search | small | `projects/SubDialog.tsx:118` |
| Floss, beads lists | unreachable / nothing of your own / none in designs / Nothing matches | offline / empty / search | large | `threads/InventoryListView.tsx:43-62` |
| Fabrics list | same set for fabrics | same | large | `fabrics/FabricListView.tsx:61-78` |
| Phone stash, fabrics | Nothing matches | search, a filter (an empty stash: C4) | large | `mobile/StashScreen.tsx:69`, `FabricsScreen.tsx:82` |
| Stitches list | None yet / none used / Nothing matches | empty / search | large | `stitches/StitchesView.tsx:71` |
| Right detail panel | Nothing picked | none picked | small | `common/MaterialPanel.tsx:106` |
| Card: stash, projects blocks | The stash can’t be reached | offline | small | `stash/StashSectionView.tsx:27,155,165` |
| Fabric picker | unreachable / Nothing matches | offline / search | small | `common/FabricPicker.tsx:47,74` |
| Key colour picker | No … threads yet / Nothing matches | empty / search | bird | `dialogs/key-entry/KeyColourPickerView.tsx:71` |
| PDF chart thread search | Nothing matches | search | bird | `dialogs/pdf-chart/ThreadSearch.tsx:23` |
| Side panel: key | Your key is empty. / Nothing in the key matches. | empty / search | small | `side/KeyPanelView.tsx:48` |
| Side panel: versions | No snapshots yet. / couldn’t be read | empty / failed | small | `side/VersionsPanelView.tsx:36` |
| Dialog: replace colour | Nothing to replace / no other entry / Nothing matches | empty / search | small | `dialogs/ReplaceKeyView.tsx:20,57` |
| Dialog: print preview | Add a chart… / preview couldn't be made | nothing chosen / failed | small | `dialogs/PrintView.tsx:138` |
| PDF viewer | This page can’t be shown. | render failed | small | `dialogs/PdfViewer.tsx:108` |
| Reference window | The picture couldn’t be shown | load failed | small | `references/ReferenceWindowView.tsx:60` |
| Account space (laptop, phone) | …can’t be read offline yet | offline | small | `account/AccountSection.tsx:21`, `mobile/AccountScreen.tsx:49` |
| Account deleted | …are deleted | after deletion | large | `account/AccountView.tsx:32` |
| Admin access / stats | couldn’t load / no match / nothing counted | failed / empty | md error, no match large, nothing counted small | `admin/AccessView.tsx:25`, `stats/StatsView.tsx:55,67` |
| Help search | Nothing found | search | small | `help/HelpSearch.tsx:46` |
| 404 | Page not found | bad address | large | `common/NotFound.tsx` |
| Guard | Sign in / not your role / Can't reach your account | access | large | `nav/PageGuard.tsx` |
| Phone Received | Nothing has arrived | empty | large | `mobile/ReceivedScreen.tsx:39` |
| Phone: laptop-only, coming soon | — | device | large | `mobile/OnLaptop.tsx`, `MobileSoon.tsx` |
| Offline page (service worker) | You're offline | no network | stork | `install/serviceWorker.ts:98` |
| Side panel: checks results | All good | checks ran, no findings | small `done` | `side/ChecksPanelView.tsx` |
| Side panel: totals, "to buy" | Nothing to buy | no stitches | small `empty` | `side/TotalsPanelView.tsx` |
| Tip card | You know them all! | no tip left (today never: some tips are always worth showing, `core/tips/tips.ts`) | small `done` | `tips/TipCardView.tsx` |
| Dialog: photos of a design | This design has no references | empty list | small `empty` | `home/dialogs/PhotosDesignDialog.tsx` |
| Stats page: graph | No crosses logged this month / this year / yet | no crosses in the period | small `empty`; large when it has no projects at all | `projects/PeriodStatsView.tsx` |
| Projects: right panel | Choose what you are stitching | none being stitched | small `choose` | `projects/ProjectsApp.tsx` |
| Dialog: share picture | The picture couldn’t be made | its pictures or fonts can't be read | small `failed` | `projects/ShareView.tsx` |
| Floss, beads, fabrics, stitches: In my designs | Your designs couldn’t be read. | the account's list, or every design, out of reach | large `offline` | `threads/InventoryListView.tsx`, `fabrics/FabricListView.tsx`, `stitches/StitchesView.tsx` |
| Colour / fabric / stitch card: designs | Your designs couldn’t be read. | the same | a line and Try again, no stork | `common/UsesList.tsx` |
| A page breaks | Something broke | an error while it is drawn | large `failed`, under the bar (the landing and a phone: without it) | `app/Crash.tsx`, `src/app/[locale]/**/error.tsx` |
| A page not on this device yet, offline | This page can’t be reached | its code was never loaded | large `offline`, under the bar | `app/Crash.tsx` (`PageCrash` in `app/AppRoot.tsx`) |
| The layout breaks | Something broke | the same, everywhere | large `failed`, a document of its own | `app/GlobalCrash.tsx`, `src/app/global-error.tsx` |

## 4. Not a place with nothing

- Home, right panel, only the title (`home/HomeView.tsx:68`): seen only while loading. With no designs the whole page is the stork.
- Notices over content (read-only, stale checks, unknown colours, account full/down in `readerCheck/CheckView.tsx:84`), hints under controls (forecast, bulk days), "none" as a value (`OwnStock`, status bar entry, current tool), DB upgrade modals.

## 5. Phone: put off

Skipped for now (31 Dec), nothing decided.

| # | Place | Now | Cause | Stork | File |
|---|---|---|---|---|---|
| C1 | Stats, nothing logged | zeros, no graph, no words | empty period | `empty`, large; the words of A8 | `mobile/StatsScreen.tsx:36-47` |
| C2 | Stats, projects can't be reached | **spinner stays** | offline: `useYearStats` drops `failed` | `offline`, large, Try again; as the laptop's | `mobile/StatsScreen.tsx:20`, `projects/useYearStats.ts:9` |
| C3 | Stash, fabrics: own ones can't be read | floss, beads: a bare "Try again"; fabrics: nothing said | offline | `offline`, small, above the list; as the laptop's | `mobile/StashScreen.tsx:79`, `mobile/FabricsScreen.tsx:81` |
| C4 | Stash, fabrics: nothing there yet | the frog, "Nothing matches" | nothing added, no search | the laptop's choice (`filterArt`: `empty`, `done`) and its words | `mobile/StashScreen.tsx:69`, `mobile/FabricsScreen.tsx:82` |
| C5 | Received: pick a project | No project to put it in… | no suitable project | `empty`, small | `mobile/ReceivedScreen.tsx:121` |
| C6 | Received: unknown file | The app can’t use this file… | unsupported type | `failed`, small | `mobile/ReceivedScreen.tsx:105` |
| C7 | Received: progress file | This progress file couldn't be read | can't be read | `failed`, small | `mobile/ReceivedScreen.tsx:106` |
| C8 | Project: diary | Nothing logged yet. | no days | `empty`, small, in its fold | `mobile/ProjectScreen.tsx:115` |

C6, C7: several files can arrive at once; the stork only when it is the one file, else the line.
