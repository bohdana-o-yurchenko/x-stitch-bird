import { describe, expect, it } from "vitest";
import { cleanNote, noteFor, noteId, notesByRef } from "./notes";

describe("a note on a colour or a fabric (BACKLOG 4)", () => {
  it("one per thing, by its id; an empty text is no note", () => {
    expect(noteFor("fabric", "fabric:zweigart-3835/101", "  blue box ")).toEqual({ id: "note:fabric:zweigart-3835/101", what: "fabric", ref: "fabric:zweigart-3835/101", text: "blue box" });
    expect(noteFor("thread", "dmc:310", "   ")).toBeNull();
    expect(noteId("dmc:310")).toBe("note:dmc:310");
  });

  it("only well-formed notes are kept", () => {
    expect(cleanNote({ id: "note:dmc:310", what: "thread", ref: "dmc:310", text: "for the owl" })).toMatchObject({ text: "for the owl" });
    expect(cleanNote({ id: "note:dmc:310", what: "thread", ref: "dmc:310", text: " " })).toBeNull();
    expect(cleanNote({ id: "note:dmc:310", what: "glove", ref: "dmc:310", text: "x" })).toBeNull();
    expect(cleanNote({ id: "stash:dmc:310", what: "thread", ref: "dmc:310", text: "x" })).toBeNull();
  });

  it("by the thing they're on", () => {
    const n = noteFor("bead", "mill-hill:00557", "box 2")!;
    expect(notesByRef(new Map([[n.id, n]])).get("mill-hill:00557")).toBe("box 2");
    expect(notesByRef(null).size).toBe(0);
  });
});
