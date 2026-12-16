import { MemoryStore } from "../../src/core/sync/store";
import { accountSync } from "../../src/editor/sync/account";
import { SyncServer } from "./syncServer";

/**
 * Tests: the records engine on a memory store, its account the in-memory server — for stores (the stash) that sit on
 * the engine, in tests that don't care how it syncs. Import it before the stores load.
 */
export const memoryServer = new SyncServer();
/** Each person's local database (and the guest's, "guest"), kept while the test file runs. */
export const memoryStores = new Map<string, MemoryStore>();
accountSync.useFactory(async (user) => {
  const key = user ?? "guest";
  if (!memoryStores.has(key)) memoryStores.set(key, new MemoryStore());
  const t = () => memoryServer.transport(accountSync.get().engine?.clientId ?? "");
  return { store: memoryStores.get(key)!, transport: { pull: (s, o) => t().pull(s, o), put: (...a) => t().put(...a), del: (...a) => t().del(...a) } };
});
