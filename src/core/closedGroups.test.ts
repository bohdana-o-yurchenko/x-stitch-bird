import { describe, expect, it } from "vitest";
import { cleanClosed, isClosed, withClosed } from "./closedGroups";
import { keyClass } from "./storageKey";

/* Redesign L5: a page remembers which of its groups were closed. */

describe("the closed groups of a page", () => {
  it("all open at first, but those closed from the start", () => {
    expect(isClosed({}, "projects", "active")).toBe(false);
    expect(isClosed({}, "projects", "done", ["done"])).toBe(true);
  });

  it("closed and opened again are remembered, each page its own", () => {
    let all = withClosed({}, "projects", "active", true, ["done"]);
    all = withClosed(all, "projects", "done", false, ["done"]);
    expect([isClosed(all, "projects", "active", ["done"]), isClosed(all, "projects", "done", ["done"])]).toEqual([true, false]);
    expect(isClosed(all, "project", "active")).toBe(false);
  });

  it("only what differs from the start is kept", () => {
    const all = withClosed(withClosed({}, "projects", "done", false, ["done"]), "projects", "active", true, ["done"]);
    expect(withClosed(withClosed(all, "projects", "done", true, ["done"]), "projects", "active", false, ["done"])).toEqual({});
  });

  it("anything broken in storage is as nothing kept; good pages beside it stay", () => {
    for (const bad of [null, 3, "x", [], { projects: null }, { projects: ["done"] }, { projects: { done: "yes" } }]) expect(cleanClosed(bad)).toEqual({});
    expect(cleanClosed({ projects: { done: false, active: 1 }, home: { mine: true } })).toEqual({ projects: { done: false }, home: { mine: true } });
    // a name of the language's own objects is a group like any other
    expect(isClosed({}, "constructor", "toString")).toBe(false);
  });

  it("one key of this browser, a setting", () => expect(keyClass("closedGroups")).toBe("setting"));
});
