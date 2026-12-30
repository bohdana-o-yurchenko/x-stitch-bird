import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pushOverlay, resetOverlays, whenBack } from "./overlays";

/** A browser's history, as far as overlays use it: entries, the current one, popstate on back. */
function fakeBrowser() {
  const entries: unknown[] = [null];
  let at = 0;
  const listeners: (() => void)[] = [];
  const history = {
    get state() {
      return entries[at];
    },
    pushState(state: unknown) {
      entries.splice(at + 1);
      entries.push(state);
      at++;
    },
    replaceState(state: unknown) {
      entries[at] = state;
    },
    back() {
      if (at > 0) {
        at--;
        queueMicrotask(() => listeners.forEach((l) => l()));
      }
    },
  };
  vi.stubGlobal("window", { history, addEventListener: (_: string, l: () => void, o?: { once?: boolean }) => {
    const heard = o?.once ? () => { listeners.splice(listeners.indexOf(heard), 1); l(); } : l;
    listeners.push(heard);
  } });
  return { history, back: () => history.back(), depth: () => at };
}
const tick = () => new Promise<void>((r) => queueMicrotask(r));

beforeEach(() => resetOverlays());
afterEach(() => vi.unstubAllGlobals());

describe("Android back closes what is open on top (mobile 2.4)", () => {
  it("back closes the top overlay, the one under it next", async () => {
    const b = fakeBrowser();
    const closed: string[] = [];
    pushOverlay(() => closed.push("sheet"));
    pushOverlay(() => closed.push("drawer"));
    expect(b.depth()).toBe(2);
    b.back();
    await tick();
    expect(closed).toEqual(["drawer"]);
    b.back();
    await tick();
    expect(closed).toEqual(["drawer", "sheet"]);
  });

  it("closing from the screen takes its entry off again, and that isn't taken for the person pressing back", async () => {
    const b = fakeBrowser();
    const closed: string[] = [];
    const release = pushOverlay(() => closed.push("a"));
    pushOverlay(() => closed.push("b"));
    release();
    // "a" isn't the current entry ("b" is): nothing is undone yet
    expect(b.depth()).toBe(2);
    const releaseB = pushOverlay(() => closed.push("c"));
    releaseB();
    await tick();
    await tick();
    expect(b.depth()).toBe(2);
    expect(closed).toEqual([]);
  });

  it("one closes and another opens at the same moment: the new one takes the entry over, back closes it and stays on the page", async () => {
    const b = fakeBrowser();
    const closed: string[] = [];
    b.history.pushState({ __NA: true });
    const release = pushOverlay(() => closed.push("a"));
    release();
    pushOverlay(() => closed.push("b"));
    await tick();
    await tick();
    expect([b.depth(), closed]).toEqual([2, []]);
    b.back();
    await tick();
    expect([b.depth(), closed]).toEqual([1, ["b"]]);
  });

  it("after a navigation the overlay's entry is not the current one: nothing is gone back", async () => {
    const b = fakeBrowser();
    const release = pushOverlay(() => {});
    // the router goes to another page
    b.history.pushState({ __NA: true });
    release();
    await tick();
    expect(b.depth()).toBe(2);
  });

  it("an item of a sheet's menu goes on only when the sheet's entry is off: nothing it opens is gone back from", async () => {
    const b = fakeBrowser();
    const done: number[] = [];
    whenBack(() => done.push(b.depth()));
    expect(done).toEqual([0]);
    const release = pushOverlay(() => {});
    release();
    whenBack(() => {
      done.push(b.depth());
      b.history.pushState({ __NA: true });
    });
    await tick();
    await tick();
    expect(done).toEqual([0, 0]);
    expect(b.depth()).toBe(1);
  });
});
