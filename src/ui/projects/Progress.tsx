/*
 * A project's progress (SPEC §15.74): the summary under its title, logging a day, and its history. The logic is in the
 * hooks (useProgressLog, useQuickLog, useLogDialog, useDaysLeft, useStitchesPlan, useImportProgress, useProgress), the
 * looks in the *View files; this file keeps the names the pages import.
 */
export { DaysLeftSection as DaysLeft } from "./DaysLeftSection";
export { StitchesPlanSection as StitchesPlan } from "./StitchesPlanSection";
export { ProgressSection as ProgressCard } from "./ProgressSection";
export { QuickLogSection as QuickLog } from "./QuickLogSection";
export { LogDialogSection as LogDialog } from "./LogDialogSection";
export { useImportProgress } from "./useImportProgress";
export { percent, useGuess, useProgress, useProgressOf, useProgressReady, useUsualPace } from "./useProgress";
