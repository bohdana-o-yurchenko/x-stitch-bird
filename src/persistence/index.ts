import { indexedDbReferenceRepository, indexedDbSnapshotRepository, indexedDbUnderlayRepository } from "./local/indexedDbRepositories";
import { indexedDbImageRepository } from "./local/indexedDbImages";
import { indexedDbDraftStore, indexedDbPatternRepository } from "./local/browserLibrary";
import { withAccount } from "./cloud/accountPatterns";
import { accountPictures } from "./cloud/accountPictures";
import type { Persistence } from "./ports";

/** The one place that chooses where things are stored. Signed-in users will get API repositories here. */
export function createPersistence(): Persistence {
  const { references, underlays, ...pictures } = accountPictures({ references: indexedDbReferenceRepository, underlays: indexedDbUnderlayRepository, images: indexedDbImageRepository });
  return {
    patterns: withAccount(indexedDbPatternRepository, pictures),
    references,
    underlays,
    draft: indexedDbDraftStore,
    snapshots: indexedDbSnapshotRepository,
    images: indexedDbImageRepository,
    pictures,
  };
}

export type * from "./ports";
export { account, accountApi, accountList, accountPatternApi, accountRevs, accountUsageApi, patternsWaiting, type AccountUsage } from "./cloud/accountPatterns";
export { liveApi, versionApi } from "./cloud/livePatterns";
export { accountPictureApi, pictureIdsOf, pictureOutbox } from "./cloud/accountPictures";
export { roomLedger, type LedgerEntry } from "./cloud/roomLedger";
export { accessApi, type MyAccess } from "./cloud/accountAccess";
export { fetchUsageTotals, sendUsage } from "./cloud/usage";
export { syncApi, syncManifest, deviceLabel, type SyncDevice, type SyncManifest } from "./cloud/syncApi";
export { openOwnerDb, deleteOwnerDb, ownerDbName, dbState, type DbState } from "./local/ownerDb";
export { setPatternOwner, patternsReady, patternOwnerNow, patternBooks } from "./local/patternDb";
/** This browser's pictures by content id (a project's photo kept here for offline, B68 §15). */
export { indexedDbImageRepository as localImages } from "./local/indexedDbImages";
/** This browser's own pattern files, without the account's list (the full download compares the two, B68 §15). */
export { indexedDbPatternRepository as localPatterns } from "./local/browserLibrary";
export { patternEvents, type PatternEvent } from "./cloud/patternEvents";
