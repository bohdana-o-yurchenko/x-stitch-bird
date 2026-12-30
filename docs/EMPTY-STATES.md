# Empty and error states (30 Dec 2026, from the code)

"Stork" = `kit/Placeholder` (or `PickList`'s bird). Paths are under `src/ui/`. Messages are the `en` ones.
Not covered: toasts, form field errors, confirm dialogs, `/dev/*`. Nothing was run in the browser.

## 1. Missing: a place says it in plain text

### Empty or nothing found

| Place | Message | Cause | File |
|---|---|---|---|
| Side panel: totals, "to buy" | Nothing to buy: there are no stitches in the design yet. | no stitches | `side/TotalsPanelView.tsx:74` |
| Side panel: checks results | Nothing found. | checks ran, no findings | `side/ChecksPanelView.tsx:69` |
| Side panel: reference windows | hint: "A photo, scan or PDF… in a window" | no windows | `side/ReferencesPanelView.tsx:17` |
| Dialog: photos of a design | This design has no references. | empty list | `home/dialogs/PhotosDesignDialog.tsx:26` |
| Colour / stitch / fabric card: patterns list | Not in any of my designs yet. | unused | `common/UsesList.tsx:29` |
| Colour / fabric card: projects list | Not in any of my projects yet. | unused | `stash/StashSectionView.tsx:85,102` |
| Fabric panel: similar fabrics | No other fabric looks like it yet. | no match | `fabrics/FabricPanelView.tsx:39` |
| Projects: right panel (starred) | The projects you are stitching now will stand here… | none starred | `projects/ProjectsApp.tsx:83` |
| Home: right panel (last ones) | none, only the title | nothing recent | `home/HomeView.tsx:68` |
| Stats page: graph | No crosses logged this month / this year / yet. | no crosses in period | `projects/PeriodStatsView.tsx:51` |
| Stats page: finished | Nothing finished in this time. | none finished | `projects/PeriodStatsView.tsx:73` |
| Project: extras | Anything this project needs besides floss and fabric… | no extras | `projects/ExtrasView.tsx:101` |
| Project: materials, a category | No colours yet. | no colours | `projects/MaterialsView.tsx:116` |
| Phone project: to buy | Nothing to buy. | all covered | `mobile/ProjectScreen.tsx:100` |
| Phone project: diary | Nothing logged yet. | no days | `mobile/ProjectScreen.tsx:115` |
| Phone project: extras | same as laptop extras | no extras | `mobile/ProjectScreen.tsx:163` |
| Phone Received: pick a project | No project to put it in… | no suitable project | `mobile/ReceivedScreen.tsx:121` |
| Dialog: import stash file | Nothing in this file could be read… | 0 rows read | `stash/StashFileView.tsx:62` |
| Dialog: special stitch editor | Drag on the grid to add the first stitch. | no lines | `dialogs/key-entry/SpecialEditor.tsx:174` |
| Tip card | No tips right now — you know them all! | no tip left | `tips/TipCardView.tsx:27` |

### Error

| Place | Message | Cause | File |
|---|---|---|---|
| Phone Received: unknown file | The app can’t use this file… | unsupported type | `mobile/ReceivedScreen.tsx:105` |
| Phone Received: progress file | progress-file failure text (`progressFailed`) | can't be read | `mobile/ReceivedScreen.tsx:106` |
| Dialog: PDF page picker | The previews can’t be shown, but any page can still be picked. | PDF can't be drawn | `dialogs/PdfPageView.tsx:26` |
| Dialog: no design in PDF | No design could be read | scan / unknown app | `dialogs/simple/pdfNotices.tsx:61` |
| Device section (sync panel, phone account) | Couldn’t save the app for offline + Try again | offline copy failed | `common/DeviceSection.tsx:49` |
| Sync panel: pictures download | backfill failed + Try again | download failed | `common/SyncPanelView.tsx:154` |
| Admin: account row | Couldn’t save — try again | save failed | `admin/AccountRow.tsx:49` |
| Stash row: meter | the `unread` text | stash unread | `stash/StockRow.tsx:100` |

## 2. Missing: no state at all

| Place | What happens | Cause | File |
|---|---|---|---|
| **Whole app** | Next's default error screen | a render error: no `error.tsx` / `global-error.tsx` | `app/[locale]/` |
| Phone stats | zeros, no graph, no words | year with nothing logged | `mobile/StatsScreen.tsx:36-47` |
| Patterns / projects lists in cards | spinner stays | loading rejects, no `failed` (e.g. `fabricUses()`) | `common/UsesList.tsx:28`, `fabrics/useOwnFabrics.ts:47` |
| Dialog: share picture | spinner stays | `sharePictures` rejects | `projects/useShare.ts:50`, `ShareView.tsx:15` |
| Dialog: straighten | closes silently | photo can't be loaded | `dialogs/useStraighten.ts:30` |

The last three are read from the code, not reproduced.

## 3. Done: has a stork

| Place | Message | Cause | Size | File |
|---|---|---|---|---|
| Home page | No designs yet / Your designs couldn’t be read. | empty / failed | large | `home/HomeView.tsx:37` |
| Home list | Nothing matches | search | small | `home/HomeView.tsx:70` |
| Projects page (laptop, phone) | No projects yet / Projects can’t be reached | empty / offline | large (phone error too) | `projects/ProjectsApp.tsx:40`, `mobile/ProjectsScreen.tsx:40` |
| Projects list | Nothing matches | search | small | `projects/ProjectsApp.tsx:85`, `mobile/ProjectsScreen.tsx:42` |
| Phone split view | Pick a project to open it here | none picked | small | `mobile/ProjectsScreen.tsx:54` |
| Project page | This project isn’t in your account. / can’t be reached | gone / offline | large | `projects/ProjectPage.tsx:42`, `mobile/ProjectScreen.tsx:40` |
| Project materials tab | Its design is no longer in your account / materials can’t be worked out / unread | gone, unread, offline | small | `projects/ProjectPage.tsx:77` |
| Project materials | All there — nothing to buy | covered | large | `projects/MaterialsView.tsx:93` |
| Ordering view | Nothing to order | covered | large | `stash/OrderingView.tsx:38` |
| Stats page | Projects can’t be reached | offline | small | `projects/StatsPage.tsx:30` |
| Design picker (new / link project) | Couldn’t read your designs / Nothing matches / no designs yet | failed / search / empty | small | `projects/DesignPickView.tsx:43` |
| Substitute dialog | Nothing matches | search | small | `projects/SubDialog.tsx:118` |
| Floss, beads lists | unreachable / nothing of your own / none in designs / Nothing matches | offline / empty / search | small (stash error md) | `threads/InventoryListView.tsx:43-62` |
| Fabrics list | same set for fabrics | same | small (stash error md) | `fabrics/FabricListView.tsx:61-78` |
| Phone stash, fabrics | Nothing matches | empty list (also when truly empty) | small | `mobile/StashScreen.tsx:69`, `FabricsScreen.tsx:82` |
| Stitches list | None yet / none used / Nothing matches | empty / search | small | `stitches/StitchesView.tsx:71` |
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
| Admin access / stats | couldn’t load / no match / nothing counted | failed / empty | md error, small empty | `admin/AccessView.tsx:25`, `stats/StatsView.tsx:55,67` |
| Help search | Nothing found | search | small | `help/HelpSearch.tsx:46` |
| 404 | Page not found | bad address | large | `common/NotFound.tsx` |
| Guard | Sign in / not your role / Can't reach your account | access | large | `nav/PageGuard.tsx` |
| Phone Received | Nothing has arrived | empty | large | `mobile/ReceivedScreen.tsx:39` |
| Phone: laptop-only, coming soon | — | device | large | `mobile/OnLaptop.tsx`, `MobileSoon.tsx` |
| Offline page (service worker) | You're offline | no network | stork | `install/serviceWorker.ts:98` |

## Left out on purpose (not "a place with nothing")

Notices over content (read-only, stale checks, unknown colours, account full/down in `readerCheck/CheckView.tsx:84`), hints under controls (forecast, bulk days), "none" as a value (`OwnStock`, status bar entry, current tool), DB upgrade modals.
