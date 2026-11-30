import { describe, expect, it, vi } from "vitest";
import { testEditor } from "../../tests/support/editorHarness";
import { takeHandedBack } from "./startRequest";

/* Coming from the patterns page to start a pattern (SPEC §15.37): given up when nothing is asked and nothing runs. */
const tick = () => new Promise((r) => setTimeout(r, 0));

describe("arriving to start a pattern", () => {
  it("nothing asked, nothing running: given up — the last message handed back, and back to where it came from", async () => {
    const { ed } = testEditor();
    const leave = vi.fn();
    ed.arrival.onLeave(leave);
    ed.arrival.begin();
    ed.toast("toasts.notAPattern");
    ed.arrival.watch();
    await tick();
    expect(leave).toHaveBeenCalledOnce();
    expect(takeHandedBack()).toMatchObject({ key: "toasts.notAPattern" });
  });

  it("a dialog open (a step under way): it waits; the dialog closed with no pattern: given up", async () => {
    const { ed } = testEditor();
    const leave = vi.fn();
    ed.arrival.onLeave(leave);
    ed.arrival.begin();
    ed.store.setState({ dialog: { type: "resize" } });
    ed.arrival.watch();
    await tick();
    expect(leave).not.toHaveBeenCalled();
    ed.store.setState({ dialog: null });
    await tick();
    expect(leave).toHaveBeenCalledOnce();
  });

  it("the pattern came in: it stops watching and stays", async () => {
    const { ed } = testEditor();
    const leave = vi.fn();
    ed.arrival.onLeave(leave);
    ed.arrival.begin();
    ed.store.setState({ dialog: { type: "resize" } });
    ed.arrival.watch();
    ed.store.setState({ arriving: false, dialog: null });
    await tick();
    expect(leave).not.toHaveBeenCalled();
  });

  it("not arriving: watching does nothing", async () => {
    const { ed } = testEditor();
    const leave = vi.fn();
    ed.arrival.onLeave(leave);
    ed.arrival.watch();
    ed.arrival.check();
    await tick();
    expect(leave).not.toHaveBeenCalled();
  });
});
