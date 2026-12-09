import { MemoryStore } from "../../src/core/sync/store";
import { accountSync } from "../../src/editor/sync/account";
import { SyncServer } from "./syncServer";

/**
 * Tests: the records engine on a memory store, its account the in-memory server — for stores (the stash) that sit on
 * the engine, in tests that don't care how it syncs. Import it before the stores load.
 */
export const memoryServer = new SyncServer();
accountSync.useFactory(async () => {
  const t = () => memoryServer.transport(accountSync.get().engine?.clientId ?? "");
  return { store: new MemoryStore(), transport: { pull: (s, o) => t().pull(s, o), put: (...a) => t().put(...a), del: (...a) => t().del(...a) } };
});
