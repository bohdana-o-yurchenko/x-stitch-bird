import { countUse, mergeTipState, newTipState, today, validTipState, type TipState } from "@/core/tips/tips";
import { local } from "@/core/storageKey";
import { applyWhenOpen, itemsWhenOpen } from "./sync/open";

/** Written into the open database this long after a change (and when the page goes, or tips go off). */
const WRITE_MS = 10_000;

/**
 * Tip of the day's memory (SPEC §15.60): tips seen, the day of the last one, on or off, and how often each feature
 * was used by click and by key — the record `tips` (B68 step B): the account's when signed in, the guest's database
 * signed out. Every write merges (`tips.merge`), so another device's tips and uses are never lost.
 */
export class TipsService {
  state: TipState;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private dirty = false;

  constructor() {
    this.state = TipsService.fresh();
    void this.refresh();
  }

  /**
   * What the open database has, merged into this one — on start, on sign-in / out, and before the daily tip (sync may
   * have brought another device's).
   */
  async refresh() {
    const [stored] = await itemsWhenOpen<TipState & { id: string }>("tips").catch(() => []);
    if (!stored) return;
    const { id: _, ...s } = stored;
    void _;
    if (validTipState(s)) this.state = mergeTipState(this.state, s);
  }

  /** Someone who used the app before tips existed (the guide was seen) doesn't wait a day for the first one. */
  private static fresh(): TipState {
    let old = false;
    try {
      old = !!local.get("guideSeen");
    } catch {
      // no storage: a new person
    }
    return newTipState(today(), old);
  }

  /** A command run (feature usage counting, SPEC §15.54, hands each one here too). */
  count(feature: string, via: "click" | "key") {
    countUse(this.state, feature, via);
    this.changed();
  }

  markShown(id: string) {
    this.state.shown[id] = Date.now();
    this.changed();
  }

  /** Today's tip came: the next one tomorrow. */
  shownToday() {
    this.state.day = today();
    this.changed();
  }

  setOff(off: boolean) {
    this.state.off = off;
    this.state.offAt = Date.now();
    this.changed(true);
  }

  private changed(soon = false) {
    this.dirty = true;
    if (soon && this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.timer ??= setTimeout(() => void this.write(), soon ? 0 : WRITE_MS);
  }

  private async write() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (!this.dirty) return;
    this.dirty = false;
    if (!(await applyWhenOpen("tips", "tips", "tips.merge", [structuredClone(this.state)]))) this.dirty = true;
  }

  /** Signed in or out: the other database's state merged in (the guest's is adopted into the account's). */
  async setSignedIn(on: boolean) {
    void on;
    await this.write();
    await this.refresh();
  }

  /** The page is going: write everything now. */
  flush() {
    void this.write();
  }
}
