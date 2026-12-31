import { pressOf } from "@/core/usage/featureUsage";
import { sendUsage } from "@/persistence";
import { accountSync } from "./sync/account";
import { UsageCounter } from "./usage";

const counter = new UsageCounter(() => !!accountSync.get().user, sendUsage);

/** The projects' side's part of the feature counts (SPEC §15.54, §15.109): one counter for the whole visit. */
export const pageUsage = {
  /** A control pressed on a page, by its id; one with nothing to count is left out. */
  press(page: string, id: string) {
    const press = pressOf(page, id);
    if (press) counter.count(press.command, press.name, "click");
  },
  flush: () => counter.flush(),
};
