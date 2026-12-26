# Redesign inventory

Step 1 of [redesign-plan.md](redesign-plan.md): every surface of the app as the code has it on branch `redesign`,
2026-12-23. 146 rows. Check: `node scripts/redesign-coverage.mjs` (every id of `src/ui/testIds.baseline.json` is here).

## How to read it

- **web / phone / tablet**: `✓` there · `own` its own screen (`src/ui/mobile`) · `split` own, list beside the project ·
  `shared` the web part inside a phone screen · `web` the web page, narrowed · `laptop` "Open this on a laptop" ·
  `drawer` in the phone's drawer · `soon` "Mobile is coming" · `no` not on that screen.
- Phone and tablet columns describe the build with `NEXT_PUBLIC_MOBILE_SCREENS=1`. **The released app has none of it:**
  a phone gets AP21 on every page, a tablet gets the web layout.
- **states** to design: `L` loading · `E` empty · `X` error, Try again · `R` read-only or locked · `O` signed out ·
  `T` long texts (Ukrainian) · `M` one or hundreds of items · `F` offline, not saved, or a failed action.
  Marked from the code; not every state has its own picture.
- **picture**: light, English. `looks:x` = `tests/e2e/looks.spec.ts-snapshots/x-light-desktop-darwin.png` (also dark);
  the rest = `docs/redesign-pictures/x.png`. Neither is in git. Taken again with:
  - `REDESIGN_PICTURES=1 pnpm exec playwright test redesign --project=desktop`
  - `REDESIGN_PICTURES=1 NEXT_PUBLIC_MOBILE_SCREENS=1 pnpm exec playwright test redesign --project=desktop` (phone, tablet)
  - `pnpm exec playwright test looks --update-snapshots`

## Surfaces

### Pages

| id | surface | file (`src/ui/`) | web | phone | tablet | states | testIds | picture | web design | phone design |
|---|---|---|---|---|---|---|---|---|---|---|
| PG01 | Projects (list) | projects/ProjectsApp.tsx<br>mobile/ProjectsScreen.tsx | ✓ | own | split | L E X R O T M F | `projects-page` `projects-loading` `projects-empty` `project-add` | looks:projects<br>projects-loading<br>projects-empty<br>projects-many<br>phone-projects<br>phone-projects-loading<br>phone-projects-empty<br>tablet-projects | S1-projects-web, S1-projects-web-parts | S1-projects-phone-long, S1-projects-phone-parts, tablet: S1-projects-tablet |
| PG02 | Project | projects/ProjectPage.tsx<br>mobile/ProjectScreen.tsx | ✓ | own | split | L E X R O T M F | `project-view` | looks:project<br>project-finished<br>project-with-pattern<br>phone-project | S2-project-web, S2-project-web-parts, S2-project-web-dark | S2-project-phone-long, S2-project-phone-parts, S2-project-phone-dark, S2-project-tablet |
| PG03 | My stats — year | projects/StatsYearView.tsx<br>projects/StatsFiguresView.tsx<br>mobile/StatsScreen.tsx | ✓ | own | own | L E X R O M | `stats-page` `stats-year` `stats-loading` | looks:stats<br>phone-stats | S4-stats-web, S4-stats-web-dark, S4-stats-web-parts, S4-share-web-parts | S4-stats-phone-all, S4-stats-phone-parts |
| PG04 | My stats — month | projects/StatsMonthPageView.tsx<br>projects/StatsMonthView.tsx<br>projects/StatsViewSwitchView.tsx | ✓ | no | no | L E X M | `stats-prev-month` `stats-next-month` `stats-month-calendar` `stats-day` `stats-view` `stats-view-year` `stats-view-month` | stats-month | S4-stats-web-month, S4-stats-web-parts, S4-share-web-parts | S4-stats-phone-all, S4-stats-phone-parts, S4-stats-phone-dark, S4-stats-tablet |
| PG05 | Floss (gallery, stash, ordering) | threads/InventoryListView.tsx<br>threads/InventoryHeadView.tsx<br>threads/ThreadListView.tsx<br>mobile/StashScreen.tsx | ✓ | own | split | L E X R O M F | `thread-scroll` `thread-search` `stash-page-` | looks:floss-gallery<br>looks:floss-compact<br>looks:floss-shopping<br>floss-loading<br>floss-empty-search<br>phone-floss<br>phone-floss-stash<br>phone-floss-shopping<br>tablet-floss | S3-floss-web, S3-stash-web-parts, S3-floss-web-dark | S3-floss-phone, S3-stash-phone-parts, S3-floss-phone-dark, S3-floss-tablet |
| PG06 | Beads | threads/InventoryListView.tsx<br>mobile/StashScreen.tsx | ✓ | own | split | L E X R O M F | — | looks:beads<br>phone-beads | S3-beads-web, S3-stash-web-parts | S3-stash-phone-parts |
| PG07 | Fabrics | fabrics/FabricListView.tsx<br>fabrics/FabricHeadView.tsx<br>mobile/FabricsScreen.tsx | ✓ | own | split | L E X R O T M F | `fabrics-page` `fabric-search` | looks:fabrics<br>phone-fabrics | S3-fabrics-web, S3-stash-web-parts | S3-stash-phone-parts |
| PG08 | Account | account/AccountView.tsx<br>account/AccountSection.tsx<br>mobile/AccountScreen.tsx | ✓ | own | own | L X O T | `account-page` `account-email` `sign-out` `device-card` | looks:account<br>phone-account | S5-account-web, S5-account-web-dark, S5-account-web-parts | S5-me-phone-all, S5-me-phone-dark, S5-me-phone-parts, S5-me-tablet |
| PG09 | Landing | landing/Landing.tsx | ✓ | soon | web | O | `landing` | landing | S7-landing-web (every width) | S7-landing-web, narrow |
| PG10 | Start (redirect; signed out + sign-in) | nav/StartPage.tsx | ✓ | web | web | L O | — | start-signed-out | S7-help-web-parts | S5-sync-phone |
| PG11 | Received (shared files) | mobile/ReceivedScreen.tsx | ✓ (the phone screen's component) | own | own | L E X R O T M F | `received-page` `received-empty` `received-file` `received-unknown` `received-new` `received-attach` `received-import` `received-photo` `pick-project` `pick-project-row` | received<br>phone-received<br>phone-received-files<br>phone-received-pick-project | — | S5-sync-phone |
| PG12 | Help (index) | help/HelpPages.tsx<br>help/HelpSearch.tsx | ✓ | web | web | E O T | `help` `help-search` | help | S7-help-web, S7-help-web-parts | S7-texts-phone-parts |
| PG13 | Help page | help/HelpPages.tsx | ✓ | web | web | O T | — | help-page | S7-help-web-page | S7-texts-phone-parts |
| PG14 | Support | support/SupportPage.tsx | ✓ | web | web | O T | `support` `support-mail` | support | S7-support-web | S7-texts-phone-parts |
| PG15 | Privacy | privacy/PrivacyPolicy.tsx | ✓ | web | web | O T | `privacy` | privacy | S7-privacy-web | S7-texts-phone-parts |
| PG16 | Editor | EditorApp.tsx<br>layout/EditorLayout.tsx<br>layout/EditorShellSkeleton.tsx<br>app/AppShell.tsx<br>stage/ChartCanvas.tsx<br>nav/EditorLink.tsx | ✓ | laptop | laptop | L E O T M F | `chart` | looks:editor | P-editor-laptop, S8-editor-states, S8-editor-dark, S8-onebar-web (open choice) | no |
| PG17 | My designs (tiles, list) | home/HomeView.tsx<br>home/DesignCard.tsx | ✓ | laptop | laptop | L E X O T M F | — | looks:designs-tiles<br>looks:designs-list<br>designs-loading<br>designs-empty | P-designs-laptop, S6-designs-web-dark, S6-designs-web-parts | — (S5-me-phone-parts) |
| PG18 | Special stitches | stitches/StitchesView.tsx<br>stitches/StitchCard.tsx | ✓ | laptop | laptop | L E O T M | `stitches-page` `stitch-groups` `stitch-new` `stitch-search` `stitch-list` `stitch-card` `stitch-view` `stitch-play` `stitch-steps` `stitch-patterns` | looks:stitches<br>looks:panel-stitch | S6-stitches-web, S6-stitches-web-dark, S6-stitches-web-parts | — (S5-me-phone-parts) |
| PG19 | App check | readerCheck/CheckView.tsx<br>readerCheck/CheckChart.tsx<br>readerCheck/CheckList.tsx | ✓ | laptop | laptop | L X O T M | `check-results-dialog` `reader-check` `check-tab-` `check-new` `check-app` `check-download` `check-results` `check-clear` `check-chart` `check-area-` `check-list` `check-item-` `check-ok` `check-issue` `check-note` | looks:reader-check<br>reader-check-results | S6-check-web-parts, S6-check-web-marks, S6-check-web-dark | — (S5-me-phone-parts) |
| PG20 | Usage statistics (admin) | stats/StatsView.tsx | ✓ | laptop | laptop | L E X M | `stats-range-` `stats-from` `stats-to` `stats-who-` `stats-summary` `stats-table` | usage | S7-usage-web, S7-admin-web-parts | — (S5-me-phone-parts) |
| PG21 | Access (admin) | admin/AccessView.tsx<br>admin/AccountRow.tsx | ✓ | laptop | laptop | L E X T M | `access-page` `access-search` `access-row` `access-roles` `grant-` `access-save` | access | S7-access-web, S7-admin-web-parts | — (S5-me-phone-parts) |

### Projects

| id | surface | file (`src/ui/`) | web | phone | tablet | states | testIds | picture | web design | phone design |
|---|---|---|---|---|---|---|---|---|---|---|
| PL01 | Focus card(s), quick log on it | projects/FocusCardView.tsx<br>projects/QuickLogView.tsx | ✓ | no | no | R T F | `focus` `focus-card` | looks:projects<br>projects-many | S1-projects-web, S1-projects-web-parts | S1-projects-phone-long, S1-projects-phone-parts |
| PL02 | Groups by status / readiness / maker; status rail | projects/ProjectGroupsView.tsx | ✓ | status only | status only | E T M | `projects-group-by` `status-rail` | looks:projects<br>projects-by-readiness<br>projects-by-maker<br>projects-many | S1-projects-web, S1-projects-web-parts | S1-projects-phone-long, S1-projects-phone-parts |
| PL03 | Search and view switch (tiles / list) | common/ListHead.tsx | ✓ | search only | search only | T | `projects-search` `projects-view` | projects-view-rows | S1-projects-web, S1-projects-web-parts | S1-projects-phone-parts |
| PL04 | Project row / tile | projects/ProjectCardView.tsx<br>projects/ProjectLineView.tsx<br>projects/ProjectChipsView.tsx<br>projects/DaysLeftView.tsx<br>common/Tiles.tsx<br>common/ListRow.tsx | ✓ | own row | own row | R T | `project-item` `project-row` `days-left` | looks:projects<br>projects-many | S1-projects-web, S1-projects-web-parts | S1-projects-phone-long, S1-projects-phone-parts |
| PL05 | Needs dot, up/down nudge, star | projects/NeedsDotView.tsx<br>projects/NudgeView.tsx<br>projects/StarButtonView.tsx | ✓ | no | no | R | `needs-dot` `star` | projects-many | S1-projects-web, S1-projects-web-parts | S1-projects-phone-parts |
| PL06 | Three in focus already: which one leaves | projects/StarButtonView.tsx | ✓ | no | no | T | `focus-replace` | focus-full | S1-projects-web-parts | S1-projects-phone-parts |
| PL07 | Queue explanation card | projects/QueueIntroView.tsx | ✓ | no | no | — | `queue` `queue-intro` | projects-empty | S1-projects-web, S1-projects-web-parts | not on the phone |
| PL08 | ⋯ menu of a project | projects/ProjectMenuView.tsx | ✓ | project screen only | project screen only | R T | — | project-menu<br>phone-project-menu | S1-projects-web-parts | S1-projects-phone-parts |
| PL09 | Delete project / link a pattern dialogs | projects/ProjectMenuView.tsx<br>common/PatternPicker.tsx | ✓ | shared | shared | L E T M | `pick-pattern` | project-delete | S1-projects-web-parts | S1-projects-phone-parts |
| PL10 | New project — how | projects/NewProjectView.tsx<br>projects/NewProjectDialog.tsx | ✓ | shared | shared | O | `new-project-` `new-from-pattern` `new-from-file` `new-without-pattern` `new-project-photo` | looks:new-project-how<br>phone-new-project | S1-new-web-parts | S1-new-phone-parts |
| PL11 | New project — pick a design | projects/NewProjectView.tsx | ✓ | shared | shared | L E X T M | `pick-patterns` `pick-from-stash` | looks:new-project-pick | S1-new-web-parts | S1-new-phone-parts |
| PL12 | New project — details | projects/NewProjectAboutView.tsx<br>projects/NewProjectDialog.tsx | ✓ | shared | shared | R T | `new-card-` `new-source-` `new-status` `new-` `new-started` `new-finished` `new-progress` `progress-added` `new-add-progress` `new-project-name` `new-attached` `new-project-maker` `new-project-stitches` | looks:new-project-details | S1-new-web-parts, S1-new-web-dark | S1-new-phone-parts |
| PL13 | Finished: congratulations | projects/CelebrationView.tsx | ✓ | shared | shared | T | `celebration` `celebrate-leftovers` `celebrate-share` `celebrate-close` | celebration | S4-celebrate-web, S2-finish-web-parts | S2-finish-phone |
| PL14 | Finished: kit leftovers | projects/LeftoversView.tsx | ✓ | shared | shared | T M | `leftovers-save` `leftovers-dialog` `leftovers-rows` `leftovers-left` | leftovers | S2-finish-web-parts | S2-project-phone-sheets |

### A project

| id | surface | file (`src/ui/`) | web | phone | tablet | states | testIds | picture | web design | phone design |
|---|---|---|---|---|---|---|---|---|---|---|
| PJ01 | Head: picture, name, maker, status, read-only notes | projects/ProjectHeadView.tsx<br>projects/InlineTextView.tsx | ✓ | own (name, status) | own (name, status) | R T F | `project-name` `project-maker` `project-status` `status-` `status-hint` `read-only` `pattern-not-editable` `project-picture` `photo-take` `back-to-projects` | looks:project<br>project-status-menu<br>maker-pick<br>phone-project | S2-project-web, S2-project-web-parts, S2-project-web-dialogs | S2-project-phone-parts, S2-project-phone-sheets |
| PJ02 | Progress card, chart, forecast | projects/ProgressCardView.tsx<br>projects/InProgressView.tsx<br>projects/FinishedCardView.tsx<br>common/base/BaseControls.tsx | ✓ | own (stepper) | own (stepper) | E R F | `progress` `progress-card` `progress-more` `forecast` `what-if` `chart-` `share-project` `import-progress` | looks:project<br>project-finished<br>phone-project | S2-project-web, S2-project-web-dark, S2-project-web-parts | S2-project-phone-long, S2-project-phone-parts |
| PJ03 | Quick log | projects/QuickLogView.tsx | ✓ | own (quick steps) | own (quick steps) | R F | `quick-log` `quick-crosses` `quick-percent` `quick-log-add` `quick-stepper` `quick-step` | looks:project<br>toast | S2-project-web, S2-project-web-parts | S2-project-phone-long |
| PJ04 | Log a day | projects/LogDialogView.tsx<br>common/TimeSpent.tsx<br>common/DateField.tsx<br>kit/DateField.tsx | ✓ | no | no | R T | `log-dialog` `log-mode-` `log-value` `log-day` `calendar-prev` `calendar-next` `calendar-today` `time-spent` | log-day<br>date-picker | S2-project-web-dialogs | S2-project-phone-sheets |
| PJ05 | Several days | projects/DaysDialogView.tsx | ✓ | no | no | T | `days-dialog` `days-from` `days-to` `days-crosses` `days-` `days-summary` | log-days | S2-project-web-dialogs | S2-project-phone-sheets |
| PJ06 | Days left / how long, stitches plan | projects/DaysLeftView.tsx<br>projects/StitchesPlanView.tsx | ✓ | no | no | E R | `stitches-plan` | looks:project | S2-project-web (facts: Займе) | S2-project-phone-parts |
| PJ07 | Diary | projects/DiaryView.tsx | ✓ | own, read only | own, read only | E R T M F | `diary` `diary-add` `add-day` `add-days` `history-day` `delete-day` `diary-event` `event-date-field` `event-date` `event-remove` `project-diary` | project-diary | S2-project-web-parts, S2-project-web-dialogs | S2-project-phone-parts, S2-project-phone-sheets |
| PJ08 | Materials: readiness strip and tables | projects/MaterialsView.tsx<br>projects/ColourTableView.tsx<br>projects/BuyToolsView.tsx<br>common/ReadinessStrip.tsx<br>common/BuyButtons.tsx<br>common/BuyStepper.tsx<br>common/ColourPickList.tsx | ✓ | own (to buy only) | own (to buy only) | L E X R T M F | `project-materials` `materials-folded` `show-materials` `readiness` `filter-all` `filter-buy` `project-fabric` `mark-kitted` `start-stitching` `wish-note` `nothing-to-buy` `source-` `row-` `from` `state` `taken-by` `received` `project-` `together` `ready-` `to-buy` `to-buy-n` `bought` `order` `from-kit` `from-stash` `row-replace` `card-` | looks:project<br>project-materials<br>project-to-buy<br>colour-source-menu | S2-project-web-kitted, S2-project-web-parts, S2-project-web-dialogs | S2-project-phone-parts, S2-project-phone-sheets, S3-stash-phone-sheets |
| PJ09 | Fabric card and its menu | projects/FabricCardView.tsx<br>projects/useFabricCard.ts | ✓ | no | no | R T F | `project-fabric-table` `fabric-hint` `fabric-state` `project-piece` `piece-size` `fabric-received` `choose-fabric` `project-fabric-menu` `project-fabric-pick` `project-base` `project-fabric-reset` `over-dialog` `over-one` `over-two` | project-fabric-menu | S2-project-web-dialogs | S2-project-phone-parts, S2-project-phone-sheets |
| PJ10 | Base dialog (what it's stitched on) | projects/FabricCardView.tsx<br>common/base/BaseControls.tsx | ✓ | no | no | R | `base-dialog` `base-thickness` `base-from` `base-kit` `base-own` `base-label` `base` `fabric-count` | base-dialog | S2-project-web-dialogs | S2-project-phone-sheets |
| PJ11 | Replace a colour | projects/SubDialog.tsx<br>common/ColourPickList.tsx | ✓ | no | no | E T M | `sub-summary` `sub-use` `sub-kind-` `sub-replaced` `sub-list` `sub-pick` `sub-clear` `sub-search` `sub-brand` `sub-in-stash` `sub-all` `sub-brands` `sub-chip` | looks:replace-colour | S2-project-web-dialogs | S2-project-phone-sheets |
| PJ12 | Change colours / Take from the stash / add extra | projects/MaterialsView.tsx<br>projects/ColourRows.tsx | ✓ | no | no | T M | `manual-` `manual-unit-` `add-` `take-` | change-colours<br>take-dialog | S2-project-web-dialogs | S2-project-phone-sheets |
| PJ13 | To get (checklist) | projects/ExtrasView.tsx | ✓ | own | own | E R T M F | `extra-rows` `extra-not-ordered` `extra-remove` `extra-row` `extra-got` `extra-text` `extra-ordered-tag` `extra-received` `check-input` `check-add` `project-extras` `extras-empty` `extra-order` | project-to-get | S2-project-web-parts, S2-project-web-dialogs | S2-project-phone-parts |
| PJ14 | Files (pattern, chart, export) | projects/ProjectFilesView.tsx | ✓ | no | no | L E X R T | `project-files` `project-file` `file-open` `file-download` `project-own-pattern` `project-open-pattern` `pattern-export` | project-with-pattern | S2-project-web-parts, S2-project-web-dialogs | S2-project-phone-parts |
| PJ15 | Info (facts, cost) | projects/ProjectInfoView.tsx | ✓ | no | no | L E R | `project-facts` `project-stitches` `project-prices` `cost-toBuy` `cost-all` | looks:project<br>project-with-pattern | S2-project-web | S2-project-phone-parts |
| PJ16 | Prices dialog | prices/PricesView.tsx | ✓ | no | no | M | `price-` `prices-dialog` `prices-save` `prices-currency` | prices | S2-project-web-dialogs | S2-project-phone-sheets |
| PJ17 | Share picture (project, month, year) | projects/ShareView.tsx | ✓ | no | no | L T | `share-dialog` `share-size-` `share-part-` `share-month` `share-year` | looks:share<br>share-month | S2-project-web-dialogs (a project), S2-finish-web-parts (a finished one), S4-share-web-parts (month, year) | S2-project-phone-sheets |
| PJ18 | Add a finished project (from stats) | projects/StatsYearView.tsx | ✓ | no | no | R | `add-finished` | looks:stats | S4-stats-web, opens S1-new-web-parts (Завершено) | S4-stats-phone-all |

### Floss, Beads, Fabrics

| id | surface | file (`src/ui/`) | web | phone | tablet | states | testIds | picture | web design | phone design |
|---|---|---|---|---|---|---|---|---|---|---|
| MT01 | Brands → series tree, stash switches | kit/Tree.tsx<br>threads/MaterialsNavView.tsx<br>fabrics/FabricFiltersSection.tsx | ✓ | filter sheet | filter pane | L E M T | `stash-filters` `stash-filter-panel` `filter-brand` `fabric-makers` | looks:floss-gallery<br>phone-floss-filters | S3-floss-web, S3-stash-web-parts | S3-stash-phone-sheets |
| MT02 | Filters: search, families, sort | threads/InventoryHeadView.tsx<br>fabrics/FabricHeadView.tsx | ✓ | own sheet | own pane | T | `thread-filters` `thread-sort` `fabric-filters` `view-` `in-patterns` `stash-view` `stash-` `show-more` | looks:floss-gallery<br>phone-floss-filters | S3-floss-web, S3-floss-web-dark, S3-stash-web-parts, S3-stash-web-dialogs | S3-stash-phone-sheets, S3-stash-phone-parts |
| MT03 | Presets and what a pattern uses | threads/PresetsView.tsx<br>threads/PatternUsesForm.tsx | ✓ | laptop | laptop | E T M | `presets` `save-preset` `uses-` `uses-fabric` `pattern-uses` `materials-` | looks:dialog-new | S3-stash-web-dialogs (used in batch 8) | laptop |
| MT04 | Colour panel (floss, bead) | threads/ColourCard.tsx<br>threads/ColourPanelView.tsx<br>threads/EmptyPanel.tsx<br>common/MaterialPanel.tsx<br>stash/StashSectionView.tsx<br>stash/AmountFieldView.tsx<br>stash/CoverageChip.tsx | ✓ | no | no | L E X R O T M F | `colour-panel` `colour-more` `colour-patterns` `colour-other-brands` `colour-shades` `colour-similar` `panel-empty` `copy-code` `stash-section` `stash-read-only` `stash-note-text` `stash-note-input` `stash-amount` `stash-piece` `stash-lacking` `stash-note` `stash-booked` `colour-projects` `colour-used` `row-amount` `coverage` | looks:panel-colour<br>floss-empty-search | S3-floss-web, S3-stash-web-parts, S3-stash-web-dialogs | S3-stash-phone-sheets |
| MT05 | Fabric panel | fabrics/FabricCard.tsx<br>fabrics/FabricPanelView.tsx | ✓ | no | no | L E X R O T M | `fabric-panel` `fabric-discontinued` `fabric-more` `fabric-patterns` `fabric-look` `fabric-same-colour` `fabric-exact` `fabric-similar` | looks:panel-fabric | S3-fabrics-web, S3-stash-web-parts | S3-floss-phone, S3-stash-phone-sheets |
| MT06 | Stash amounts (rows, steppers, add piece) | stash/StockRowView.tsx<br>stash/StashManagerView.tsx<br>mobile/StashScreen.tsx<br>mobile/FabricsScreen.tsx | ✓ | own stepper | own stepper | L X R O F | `stock-meter` `manager-row` `row-stash` `piece-chip` `add-piece` `stepper-` `stash-row` `cut-` `go-to` `buy-actions` `unlist` `list` `ordered-one` `stash-mark` `own-mark` `item-tag` `row-note` `thread-list` `list-empty` `fabric-list` | looks:floss-compact<br>add-piece-menu<br>phone-floss-stash<br>phone-add-piece | S3-floss-web, S3-beads-web, S3-fabrics-web, S3-stash-web-parts, S3-stash-web-dialogs | S3-floss-phone, S3-stash-phone-parts, S3-stash-phone-sheets |
| MT07 | Ordering (to order, on its way, change amount) | stash/OrderingView.tsx<br>stash/ShopControlsView.tsx | ✓ | own ("Shopping") | own ("Shopping") | E R F | `order-row` `ordering-empty` `order-` `ordering` `copy-list` `change-amount` `shop-row` | looks:floss-shopping<br>ordering-change-amount<br>phone-floss-shopping | S3-stash-web-parts, S3-stash-web-dialogs | S3-stash-phone-parts, S3-stash-phone-sheets |
| MT08 | Pick a fabric | common/FabricPicker.tsx<br>fabrics/FabricPickDialog.tsx | ✓ | no | no | L E X T M | `fabric-pick-list` `fabric-pick-search` | fabric-pick | S3-stash-web-dialogs | S3-stash-phone-sheets |
| MT09 | Own colour / bead dialog | threads/ThreadDialogView.tsx<br>threads/ThreadForm.tsx | ✓ | no | no | T F | `thread-dialog` `thread-duplicate` `thread-series` `thread-form` `fixed-brand` | floss-own-colour | S3-stash-web-dialogs | S3-stash-phone-sheets |
| MT10 | Own fabric dialog | fabrics/FabricDialogView.tsx | ✓ | no | no | T F | `fabric-dialog` `fabric-save` `fabric-line` `fabric-dmc-` `fabric-add` | fabric-own | S3-stash-web-dialogs | S3-stash-phone-sheets |
| MT11 | Rename / delete a brand | threads/ColourDialogsSection.tsx | ✓ | no | no | T | — | brand-menu | S3-stash-web-dialogs | S3-stash-phone-sheets |
| MT12 | Stash file: export, import, undo | stash/StashFileView.tsx | ✓ | no | no | E R X F | `stash-file` `undo-sitting` `import-found` `import-skipped` `import-replace` | floss-stash-file-menu<br>stash-import | S3-stash-web-dialogs | S3-stash-phone-sheets |

### Account and app

| id | surface | file (`src/ui/`) | web | phone | tablet | states | testIds | picture | web design | phone design |
|---|---|---|---|---|---|---|---|---|---|---|
| AP01 | Top bar, tabs, pages menu (web) | home/HomeHeader.tsx<br>header/PagesMenu.tsx<br>common/AppBrand.tsx | ✓ | no (MobileNav) | no (MobileNav) | L O T | `tab-` `pages-bar` `pages-menu` `to-home` | looks:pages-menu<br>looks:projects | S5-account-web-parts | — (tabs) |
| AP02 | Phone frame and drawer | mobile/MobileShell.tsx<br>mobile/MobileNav.tsx<br>kit/TopBar.tsx<br>kit/Sheet.tsx | no | own | own | O T | `mobile-shell` `mobile-bar` `mobile-drawer` `mobile-nav` `mobile-sign-in` `nav-` `nav-device` `nav-help` `topbar-menu` `language` `theme-switcher` | phone-drawer | — | S5-me-phone-all (drawer gone: tab Я) |
| AP03 | Design / stitch switch | home/HomeHeader.tsx | ✓ | no | no | — | `mode-switch` `mode-design` `mode-stitch` | looks:projects<br>looks:designs-tiles | S5-account-web | — |
| AP04 | Language and theme | header/LanguageSwitch.tsx<br>theme/ThemeSwitcher.tsx<br>header/AppMenu.tsx<br>header/Glory.tsx | ✓ | drawer | drawer | — | `glory` `toolbar-options` | looks:menu-more<br>phone-drawer | S5-account-web-parts | S5-me-phone-all |
| AP05 | Account button and menu | account/AccountButton.tsx | ✓ | no | no | L O T | `account` `account-skeleton` `account-usage` `sign-in` | session-menu | S5-account-web-parts | S5-me-phone-all, S5-me-phone-parts |
| AP06 | Sign-in dialog (email, code, Google) | account/SignInDialog.tsx | ✓ | shared | shared | L X T | `sign-in-dialog` `sign-in-google` `sign-in-email` `sign-in-submit` `sign-in-code` `sign-in-code-submit` `landing-sign-in` | looks:sign-in<br>sign-in-code | S5-signin-web-parts | S5-sync-phone |
| AP07 | Session expired | account/SessionExpiredHost.tsx | ✓ | no | no | F | — | session-expired | S5-signin-web-parts | S5-sync-phone |
| AP08 | Sign out with changes waiting | account/AccountButton.tsx<br>mobile/AccountScreen.tsx | ✓ | shared | shared | F | — | sign-out-waiting | S5-sync-web-parts | S5-sync-phone |
| AP09 | Delete account | account/DeleteAccountView.tsx<br>account/AccountSection.tsx<br>mobile/AccountScreen.tsx | ✓ | shared | shared | X T | `account-delete` `account-delete-email` `account-deleted` | delete-account | S5-signin-web-parts, S5-account-web-parts | S5-sync-phone |
| AP10 | Plan, room, storage meters | account/UsageCardsView.tsx<br>common/StorageMeter.tsx | ✓ | shared cards | shared cards | L X | `account-space` `account-space-checked` `account-space-photos` `account-space-patterns` `account-space-hint` `more-space` `account-plan` `plan-` `home-usage` | looks:account<br>phone-account | S5-account-web, S5-account-web-dark, S5-account-web-parts | S5-me-phone-all, S5-me-phone-parts |
| AP11 | No room in the account | common/RoomDialog.tsx | ✓ | shared | shared | F | `room-dialog` `room-reason` | dialog-room | S5-signin-web-parts | S5-sync-phone |
| AP12 | Sync button and panel (states: synced, saving, offline, not saved, problems) | common/SyncStatusView.tsx<br>common/SyncPanelView.tsx | ✓ | no | no | L X F T | `sync-status` `sync-button` `sync-word` `sync-panel` `app-save-bar` `loading-bar` `backfill-bar` `sync-now` `sync-loading` `sync-reload` `pictures-ask` `pictures-now` `pictures-wifi` `pictures-opened` `pictures-no-room` `backfill` `backfill-retry` `sync-waiting` `sync-problems` `sync-reset` `sync-reset-hint` `sync-reset-dialog` `other-devices` `db-` | looks:sync-panel<br>offline<br>not-saved<br>sync-problems<br>sync-panel-installed<br>sync-reset | S5-sync-web-parts | S5-sync-phone |
| AP13 | This device / install | common/DeviceSection.tsx | ✓ | shared | shared | X F | `device-section` `device-tag` `device-saving` `device-retry` `device-installed` `device-install` | sync-panel-installed<br>phone-account | S5-sync-web-parts | S5-sync-phone |
| AP14 | What's new | dialogs/ChangelogDialog.tsx | ✓ | no | no | T M | — | whats-new | S5-signin-web-parts | — |
| AP15 | Tip of the day | tips/TipCardView.tsx | ✓ (editor) | no | no | T | `tip-card` `tip-show` `tip-more` `tip-next` `tip-daily` | tip-of-day | S8-tips-web | no |
| AP16 | Quick-start guide | guide/GuideTourView.tsx | ✓ (editor) | no | no | T | `guide` `guide-link` | guide | S8-tips-web | no |
| AP17 | Page toast (with Undo) | common/PageToast.tsx | ✓ | shared | shared | T F | `page-toast` | toast | P-toast-laptop, S5-sync-web-parts | P-toast-phone |
| AP18 | Page guard: sign in first, not for you, account unreachable | nav/PageGuard.tsx | ✓ | web pages only | web pages only | L X O | `sign-in-first` `not-for-you` `account-unreachable` | sign-in-first<br>not-for-you<br>account-unreachable | S5-account-web-parts | S5-me-phone-parts |
| AP19 | Not found | common/NotFound.tsx | ✓ | web | web | O | `not-found` | not-found | S5-account-web-parts | S5-me-phone-parts |
| AP20 | Open this on a laptop | mobile/OnLaptop.tsx | no | own | own | — | `on-laptop` | phone-on-laptop | — | S5-me-phone-parts |
| AP21 | Mobile is coming (released build, phones) | mobile/MobileSoon.tsx | no | own | no | — | `mobile-soon` | phone-mobile-soon | — | S5-me-phone-parts |
| AP22 | Offline page (not installed) | install/serviceWorker.ts | ✓ | web | web | F | `offline-page` | offline-page | S5-account-web-parts | S5-me-phone-parts |
| AP23 | Tooltip | common/Tooltips.tsx | ✓ | no | no | T | `tooltip` | tooltip | Tooltip | — |
| AP24 | Loading, empty, error with Try again (shared states) | common/Async.tsx<br>kit/Async.tsx<br>common/EmptyState.tsx | ✓ | shared | shared | L E X | `retry` | projects-loading<br>floss-loading<br>designs-loading<br>floss-empty-search<br>projects-empty | P-wait-laptop, P-wait-states | P-wait-phone |

### My designs

| id | surface | file (`src/ui/`) | web | phone | tablet | states | testIds | picture | web design | phone design |
|---|---|---|---|---|---|---|---|---|---|---|
| MD01 | Design card / row, Continue card | home/DesignCard.tsx<br>home/HomeView.tsx | ✓ | laptop | laptop | E R T M | `home-continue` `home-empty` `home-search` `home-sort` `home-view` `home-move` `designer-group` `home-facts` `home-pattern` `tile-bar` `time-spent-small` | looks:designs-tiles<br>looks:designs-list | P-designs-laptop, S6-designs-web-dark, S6-designs-web-parts | — |
| MD02 | ⋯ menu of a design | home/DesignMenu.tsx | ✓ | laptop | laptop | T | — | design-menu | P-designs-laptop, S6-designs-web-parts | — |
| MD03 | New ▾ menu | home/NewMenu.tsx | ✓ | laptop | laptop | — | `home-new` | new-design-menu | S6-designs-web-parts | — |
| MD04 | Rename design | home/dialogs/RenameDesignDialog.tsx | ✓ | laptop | laptop | T F | `rename-input` | design-rename | S6-designs-web-parts | — |
| MD05 | Delete design | home/dialogs/DeleteDesignDialog.tsx<br>common/widgets.tsx | ✓ | laptop | laptop | T F | `confirm-delete` | design-delete | S6-designs-web-parts | — |
| MD06 | References of a design | home/dialogs/PhotosDesignDialog.tsx | ✓ | laptop | laptop | L E X M | `photos-list` | design-photos | S6-designs-web-parts | — |

### Editor

| id | surface | file (`src/ui/`) | web | phone | tablet | states | testIds | picture | web design | phone design |
|---|---|---|---|---|---|---|---|---|---|---|
| ED01 | Header | header/Header.tsx<br>header/HeaderView.tsx | ✓ | laptop | laptop | O T F | `panel-toggle` `open-editor` `editor-shell` `app-shell` `editor-arriving` | looks:editor | P-editor-laptop, S8-editor-states | no |
| ED02 | Pattern ▾ | header/PatternMenu.tsx | ✓ | laptop | laptop | O T | — | looks:menu-pattern | S8-editor-menus | no |
| ED03 | Transform ▾ | header/useHeader.ts | ✓ | laptop | laptop | — | — | looks:menu-transform | S8-editor-menus | no |
| ED04 | More ▾ (☰) | header/AppMenu.tsx | ✓ | laptop | laptop | — | — | looks:menu-more | S8-editor-menus | no |
| ED05 | Shortcuts | header/ShortcutsInfoView.tsx | ✓ | laptop | laptop | T M | `shortcuts-button` `shortcuts` | looks:menu-shortcuts | S8-editor-menus | no |
| ED06 | Pages menu | header/PagesMenu.tsx | ✓ | laptop | laptop | O | — | looks:pages-menu | S5-account-web-parts | no |
| ED07 | Toolbar | header/ToolBarView.tsx | ✓ | laptop | laptop | R | `toolbar` `special-turn` | looks:editor<br>tooltip | P-editor-laptop, S8-editor-states | no |
| ED08 | Status bar | status/StatusBarView.tsx | ✓ | laptop | laptop | O T F | `status-entry` `save-status` | looks:editor | P-editor-laptop, S8-editor-states, S8-status-web | no |
| ED09 | Stage controls (groups, match bar, selection bar) | stage/StageControlsView.tsx | ✓ | laptop | laptop | T | `groups-toggle` `groups-pop` `group-` `underlay-edit` `deselect` `match-bar` `match-count` `match-accept` `match-decline` `match-tip` `match-view` `match-peek` | stage-groups<br>match-bar<br>selection-replace | S8-stage-web, S8-editor-menus | no |
| ED10 | Live bar (edited in another window) | stage/LiveBarView.tsx | ✓ | laptop | laptop | F | `live-bar` `live-edit-here` | live-bar | S8-stage-web | no |
| ED11 | Reference windows | references/ReferenceWindowView.tsx | ✓ | laptop | laptop | L X M | `reference-window` `ref-pages` | reference-window | S8-stage-web, S9-files-web | no |
| ED12 | Side panel frame and rail | side/SidePanelView.tsx<br>layout/EditorLayout.tsx | ✓ | laptop | laptop | — | `section-resizer` `section-` `rail-` `side-resizer` | looks:editor | P-editor-laptop, S8-side-key, S8-side-short | no |
| ED13 | Side: key | side/KeyPanelView.tsx | ✓ | laptop | laptop | E T M | `key-entry-actions` `highlight-toggle` `key-tools` `key-list` `key-entry-text` | looks:editor | S8-side-key, S8-editor-states, S8-side-short | no |
| ED14 | Side: current tool | side/CurrentToolView.tsx | ✓ | laptop | laptop | T | `current-tool` `current-tool-name` | looks:editor | S8-side-key | no |
| ED15 | Side: references | side/ReferencesPanelView.tsx<br>side/UnderlayPanelView.tsx | ✓ | laptop | laptop | L E X | `references-panel` `ref-windows` `ref-window-add` `underlay-panel` `underlay-add` `underlay-pages` `underlay-page` `underlay-rotation` `match-start` | looks:side-references<br>underlay-panel | S8-side-refs, S8-stage-web | no |
| ED16 | Side: checks | side/ChecksPanelView.tsx | ✓ | laptop | laptop | E M | `checks-panel` `lone-size` `lone-reach` `checks-run` `checks-results` `checks-position` | looks:side-checks<br>check-results | S8-side-refs | no |
| ED17 | Side: totals | side/TotalsPanelView.tsx<br>common/TimeSpent.tsx | ✓ | laptop | laptop | L E M | `totals` `ease` `tails` `buy-threads` `buy-beads` `buy-copy` `buy-csv` | looks:side-totals | S8-side-material | no |
| ED18 | Side: fabric | side/FabricPanelView.tsx | ✓ | laptop | laptop | T | `fabric-mode` `fabric-generic` `fabric-catalogue` `real-fabric` `real-fabric-count` `real-fabric-pick` `thickness` | looks:side-fabric | S8-side-material | no |
| ED19 | Side: grid | side/GridPanelView.tsx | ✓ | laptop | laptop | — | `fabric-sizes` `margin` | looks:side-grid | S8-side-material | no |
| ED20 | Side: materials | side/MaterialsPanelView.tsx | ✓ | laptop | laptop | T M | `materials` | looks:side-materials | S8-side-info | no |
| ED21 | Side: info | side/PatternInfoPanelView.tsx | ✓ | laptop | laptop | T | `info-panel` | looks:side-info | S8-side-info | no |
| ED22 | Side: versions | side/VersionsPanelView.tsx | ✓ | laptop | laptop | L E X M | `versions-panel` | looks:side-versions | S8-side-info | no |
| ED23 | Key form: add / edit / bead / special | dialogs/key-entry/KeyEntryView.tsx<br>dialogs/key-entry/LineInkPicker.tsx<br>common/SpecialDiagram.tsx | ✓ | laptop | laptop | T M | `key-form` `special-nav` `other-kinds` `special-open` `entry-type` `special-now` `colour-line` `stitch-type` `bead-placement` `key-preview` `line-ink` `line-ink-swatch` `special-line` | looks:key-add<br>looks:key-edit<br>looks:key-bead<br>looks:key-special | P-key-kinds, S8-key-more; S8-key-kind-ideas, S8-key-dup-ideas (Open choices) | no |
| ED24 | Colour picker (in the key form) | dialogs/key-entry/KeyColourPickerView.tsx | ✓ | laptop | laptop | E M | `brand-tabs` | colour-picker | P-key-kinds, S8-key-more | no |
| ED25 | Blend finder | dialogs/key-entry/BlendFinderView.tsx | ✓ | laptop | laptop | E | — | blend-finder | S8-key-more, S8-key-blend | no |
| ED26 | Symbol picker | dialogs/key-entry/SymbolPicker.tsx | ✓ | laptop | laptop | M | `symbol-quick` `symbol-button` `symbol-draw` | symbol-picker | S8-key-more | no |
| ED27 | Symbol drawer | dialogs/key-entry/SymbolDrawer.tsx | ✓ | laptop | laptop | — | `symbol-drawer` `draw-area` `draw-cuts` `draw-preview` `draw-count` `draw-tip` | symbol-drawer | S8-key-draw | no |
| ED28 | Special stitch picker | dialogs/key-entry/SpecialPickerView.tsx | ✓ | laptop | laptop | E M | `special-size` `special-picker` `special-back` `special-draw` | special-picker | P-key-kinds, S8-key-more | no |
| ED29 | Stitch editor (own special stitch) | dialogs/key-entry/SpecialEditor.tsx<br>dialogs/SpecialDrawDialogView.tsx | ✓ | laptop | laptop | E T | `special-editor` `special-save` `special-name` `special-w` `special-h` `special-start` `special-count` `special-play` `special-list` `special-row` `special-reverse` `special-area` `special-pending` | special-editor<br>dialog-specials | S6-stitches-web-parts | — |
| ED30 | Dialog: new pattern | dialogs/NewPatternView.tsx | ✓ | laptop | laptop | O T | `new-pattern` `new-later` `new-fabric-later` `new-uses` | looks:dialog-new | S9-new-web | no |
| ED31 | Dialog: print | dialogs/PrintView.tsx | ✓ | laptop | laptop | L X M | `print-presets` `print-charts` `print-cell` `print-pages` `print-preview` `print-building` | looks:dialog-print | S9-print-web | no |
| ED32 | Dialog: resize | dialogs/simple/ResizeDialog.tsx | ✓ | laptop | laptop | — | — | looks:dialog-resize | S9-size-web | no |
| ED33 | Dialog: replace colour | dialogs/ReplaceKeyView.tsx<br>dialogs/ReplaceKeyDialog.tsx | ✓ | laptop | laptop | T M | `replace-from` `replace-to` `replace-summary` | looks:dialog-replace | S9-size-web | no |
| ED34 | Dialog: go to cell | dialogs/simple/GoToCellDialog.tsx | ✓ | laptop | laptop | — | — | looks:dialog-goto | S9-size-web | no |
| ED35 | Dialog: delete key entry | dialogs/simple/DeleteEntryDialog.tsx | ✓ | laptop | laptop | T | — | dialog-delete-entry | S9-size-web | no |
| ED36 | Dialog: straighten a photo | dialogs/StraightenView.tsx | ✓ | laptop | laptop | L | `straighten` `straighten-canvas` | straighten | S9-straighten-web | no |
| ED37 | Dialog: picture to pattern | dialogs/ImageImportView.tsx | ✓ | laptop | laptop | L | — | dialog-image-import | S9-picture-web | no |
| ED38 | Dialog: mirror from centre | dialogs/simple/MirrorFromCentreDialog.tsx | ✓ | laptop | laptop | — | — | dialog-mirror | S9-size-web | no |
| ED39 | Dialog: extend canvas | dialogs/simple/ExtendCanvasDialog.tsx | ✓ | laptop | laptop | — | — | dialog-extend | S9-size-web | no |
| ED40 | Dialog: dropped file choice | dialogs/simple/fileQuestions.tsx | ✓ | laptop | laptop | T | `drop-choices` `drop-pattern` `drop-behind` `drop-reference` | dialog-drop | S9-picture-web | no |
| ED41 | Dialog: work file or .oxs | dialogs/simple/fileQuestions.tsx | ✓ | laptop | laptop | — | `file-choice` | dialog-file-choice | S9-files-web | no |
| ED42 | Dialog: same pattern already here | dialogs/simple/fileQuestions.tsx | ✓ | laptop | laptop | T | `same-pattern` | dialog-same-pattern | S9-files-web | no |
| ED43 | Dialog: unmatched colours | dialogs/simple/fileQuestions.tsx | ✓ | laptop | laptop | — | `unmatched-colours` | dialog-unmatched | S9-files-web | no |
| ED44 | Dialog: very large photo | dialogs/simple/fileQuestions.tsx | ✓ | laptop | laptop | — | — | dialog-large-photo | S9-picture-web | no |
| ED45 | Dialog: Pattern Keeper notice | dialogs/simple/pdfNotices.tsx | ✓ | laptop | laptop | M | `pk-issues` | dialog-pk-issues | S9-files-web | no |
| ED46 | Dialog: text fallback | dialogs/simple/pdfNotices.tsx | ✓ | laptop | laptop | — | — | dialog-text-fallback | S9-files-web | no |
| ED47 | Dialog: PDF page | dialogs/PdfPageView.tsx | ✓ | laptop | laptop | L X M | `pdf-page-hint` `pdf-pages` | dialog-pdf-page | S9-pdf-web | no |
| ED48 | Dialog: PDF chart (grids, faded, key) | dialogs/PdfChartDialog.tsx<br>dialogs/PdfViewer.tsx<br>dialogs/pdf-chart/GridsStep.tsx<br>dialogs/pdf-chart/KeyStep.tsx<br>dialogs/pdf-chart/ChartPreview.tsx<br>dialogs/pdf-chart/ThreadSearch.tsx | ✓ | laptop | laptop | L X E T M | `pdf-chart-` `pdf-chart-summary` `pdf-chart-keep` `pdf-viewer` `pdf-viewer-page` `pdf-viewer-zoom` `pdf-viewer-mark` `pdf-chart-size` `pdf-chart-row` `pdf-chart-line` `pdf-chart-preview` `pdf-chart-search` `pdf-chart-palette-tab` `pdf-chart-palette` | pdf-chart-grids<br>pdf-chart-key | S9-pdf-chart-web | no |
| ED49 | Dialog: PDF intro / unreadable | dialogs/simple/pdfNotices.tsx | ✓ | laptop | laptop | T | `pdf-pattern-intro` `pdf-unreadable` | dialog-pdf-intro<br>dialog-pdf-unreadable | S9-pdf-web | no |
| ED50 | Dialog: changed in two places | dialogs/LiveConflictView.tsx | ✓ | laptop | laptop | F T | `live-conflict` | dialog-live-conflict | S9-files-web | no |
| ED51 | Dialog: keep this pattern? | dialogs/KeepPatternView.tsx | ✓ | laptop | laptop | O T | `keep-pattern` | dialog-keep-pattern | S9-files-web | no |

## Test ids not visible on screen

- `photo-input` — the hidden file input behind the camera button (PJ01)
- `stash-file-input` — the hidden file input behind Import (MT12)

## Not pictured, and why

| what | why |
|---|---|
| Google's sign-in window, the system share sheet, install prompt, file pickers, the camera, the browser's print preview | the browser's or the system's, not ours |
| "Another tab has a newer / older database" notice (`db-…`, AP12) | needs two versions of the app open at once |
| Full download of the installed app: progress bars, ask about pictures, no room for them (AP12) | needs an installed app part-way through a download; the mock answers at once |
| Read-only states (`read-only`, `stash-read-only`, AP18 "read") | no account can be read-only now: stitching is `use` on the free plan too (B62). The code is still there |
| Stitcher-only account with a linked pattern (`pattern-not-editable`) | the e2e account always has designing; reachable, not taken |
| Editor still arriving (`editor-arriving`, `editor-shell`), print "building" | on screen for a moment |
| PDF chart: the faded-cells step | only the grids and key steps taken (ED48) |
| Phone: opened Materials / Diary, finishing, filters on beads and fabrics | to be replaced by the phone canvas; main screens taken |
| Dark, Ukrainian | step 1 asks light and English; `looks` has dark |

In the My designs pictures the previews are blank: the sample server has no thumbnails.

## Navigation map

As the code does it, checked in the browser with a mocked account (email-code sign-in). ⚠ = looks wrong,
**?** = needs your word. "Home" = the role's main page: designer `/patterns`, stitcher `/projects`, both = the mode
this browser kept (`xbird.mode`, **design** in a new browser).

| person | opens the site (`/`) | opens the installed app (`/start`) | reloads | signs in | signs out |
|---|---|---|---|---|---|
| signed out | Landing | the editor | same page; a gated page says "Sign in to see this page" | — | — |
| designer | `/uk/start` → `/uk/patterns` | `/patterns` | same page | see below | stays at the address |
| stitcher | → `/uk/projects` | `/projects` | same page | see below | stays at the address |
| both | → `/uk/patterns`, or `/uk/projects` if last there | the same | same page | see below | stays at the address |

**Signing in**, by where it is done:

| from | designer | stitcher | both |
|---|---|---|---|
| landing "Sign in" (`/start?sign-in=1`) | `/patterns` | `/projects` | home |
| Help, Support, Privacy | home | home | home |
| App check, Editor, Floss, Account | stays | stays (Editor: ⚠ "for designers") | stays |
| Projects | stays, ⚠ "for stitchers" | stays | stays |
| My designs | stays | stays, ⚠ "for designers" | stays |

**Signing out** stays at the address everywhere: a gated page turns into "Sign in to see this page", public pages stay,
the editor keeps a chart on screen. Changes not yet synced are asked about first. **Decided 23 Dec:** go to the landing page (not built).

- `/projects/buy` opens Floss (fixed on `dev`, `ec9f03a`; it used to end on "Page not found").
- ⚠ Signing in on a page the role doesn't have leaves the person on "not for you" instead of going home
  (`staysAfterSignIn` doesn't look at the roles). **Decided 23 Dec:** go home (not built).
- Both roles, new browser: home is My designs. **Decided 23 Dec:** right as it is.
- **?** `/` without `/en` is Ukrainian even for someone who uses the app in English (`localeDetection: false`, on purpose;
  the choice isn't remembered).
- **?** Released build, phone: landing → Open editor / Sign in ends on "Mobile is coming", signed in or not.
- ⚠ Phone screens (behind the flag): the drawer offers Projects and Account to someone signed out, and has no sign-out
  (it's on Account).

## Found while taking the pictures

- Ordering ▸ Change amount: the Save button read `common.save` — fixed on `dev`, `ec9f03a`.
- **?** Phone Floss ▸ Shopping shows "Try again" under the list (not looked into; may be the mocked account).
