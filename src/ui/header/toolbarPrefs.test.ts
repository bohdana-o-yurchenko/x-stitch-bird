import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Editor } from "@/editor/createEditor";
import { savedToolbarHide, setToolbarHide, SHOW_ALL } from "./toolbarPrefs";

const stored = new Map<string, string>();
beforeEach(() => vi.stubGlobal("localStorage", { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => void stored.set(k, v) }));
afterEach(() => {
  vi.unstubAllGlobals();
  stored.clear();
});

const setState = vi.fn();
const ed = { store: { setState } } as unknown as Editor;

describe("the toolbar's hidden groups", () => {
  it("nothing stored: all shown", () => expect(savedToolbarHide()).toEqual(SHOW_ALL));

  it("a choice is given to the editor and remembered", () => {
    setToolbarHide(ed, { shapes: true });
    expect(setState).toHaveBeenCalledWith({ toolbarHide: { shapes: true } });
    expect(savedToolbarHide()).toEqual({ shapes: true });
  });

  it("an older stored 'partials' is ignored; what can't be read shows all", () => {
    stored.set("xbird.toolbar", JSON.stringify({ partials: true, shapes: "yes" }));
    expect(savedToolbarHide()).toEqual({ shapes: false });
    stored.set("xbird.toolbar", "not json");
    expect(savedToolbarHide()).toEqual(SHOW_ALL);
  });

  it("blocked storage: the editor still gets the choice", () => {
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => { throw new Error("blocked"); } });
    setToolbarHide(ed, { shapes: true });
    expect(setState).toHaveBeenLastCalledWith({ toolbarHide: { shapes: true } });
  });
});
