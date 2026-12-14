import { local } from "@/core/storageKey";

/*
 * Whose changes wait on this device for the account (mobile plan 1.10): kept so that a session which ended while the
 * app was closed or offline is told apart from a person who signed out — the first keeps working on the account's
 * data and is asked to sign in again; the second sees the guest's. A hint (the outbox is the truth); cleared on
 * signing out with the other account keys.
 */
export const unsent = {
  /** The user whose changes wait here, or null. */
  get(): string | null {
    try {
      return local.get("unsent");
    } catch {
      return null;
    }
  },
  set(user: string, waiting: boolean) {
    try {
      if (waiting && local.get("unsent") !== user) local.set("unsent", user);
      else if (!waiting && local.get("unsent") === user) local.remove("unsent");
    } catch {}
  },
};
