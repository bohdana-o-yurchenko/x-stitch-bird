import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pushLayer } from "./layers";

let listeners: ((e: { key: string }) => void)[] = [];
const press = (key: string) => [...listeners].forEach((l) => l({ key }));

beforeEach(() => {
  listeners = [];
  vi.stubGlobal("window", {
    addEventListener: (_: string, l: (e: { key: string }) => void) => listeners.push(l),
    removeEventListener: (_: string, l: (e: { key: string }) => void) => (listeners = listeners.filter((x) => x !== l)),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("Escape closes only what is on top", () => {
  it("one press, one layer: the one under it waits for the next", () => {
    const closed: string[] = [];
    const dialog = pushLayer(() => closed.push("dialog"));
    // it goes at once, as a menu does: the dialog is on top before the press is over
    const menu = pushLayer(() => { closed.push("menu"); menu(); });
    press("Escape");
    expect(closed).toEqual(["menu"]);
    press("Escape");
    expect(closed).toEqual(["menu", "dialog"]);
    dialog();
  });

  it("another key closes nothing; with nothing open nothing listens", () => {
    const closed: string[] = [];
    const off = pushLayer(() => closed.push("a"));
    press("Enter");
    expect(closed).toEqual([]);
    off();
    off();
    expect(listeners).toHaveLength(0);
  });

  it("a layer under another can go first", () => {
    const closed: string[] = [];
    const under = pushLayer(() => closed.push("under"));
    const top = pushLayer(() => closed.push("top"));
    under();
    press("Escape");
    expect(closed).toEqual(["top"]);
    top();
  });
});
