import { beforeEach, describe, expect, it } from "vitest";
import type { Finding } from "@/core/checks/checks";
import { createPattern } from "@/core/pattern/createPattern";
import type { UnderlayData } from "@/core/underlay/underlay";
import { testEditor } from "../../tests/support/editorHarness";
import { checksScene, matchScene, scene, type UnderlayHandles } from "./chartScene";
import type { ChecksState } from "./checks/checks";
import type { MatchState } from "./matching/matching";
import { emptyOverlay, type EditorState } from "./store/editorStore";

const none: UnderlayHandles = { frame: null, buttons: [] };
const block = { x: 0, y: 0, w: 10, h: 10 };
const ghosts = createPattern(10, 10);
const review: MatchState = { phase: "review", block, proposals: [], unsure: 0, ghosts };

let st: EditorState;
/** What is drawn with these parts of the state changed. */
const drawn = (o: Partial<EditorState> = {}, handles = none) => scene({ ...st, ...o }, handles);

beforeEach(() => {
  st = testEditor(8, 8).ed.state;
});

describe("what the canvas draws", () => {
  it("takes the pattern, the palette and the rest as they are: the renderer tells a change by the object", () => {
    const s = drawn();
    expect(s.pattern).toBe(st.doc);
    expect(s.palette).toBe(st.palette);
    expect(s.viewport).toBe(st.viewport);
    expect(s.hidden).toBe(st.hiddenGroups);
    expect(s).toMatchObject({ view: st.view, mirror: "off", selection: null, floating: null, underlay: null, checks: null, match: null });
  });

  it("changes nothing in the state, and gives the same picture for the same state", () => {
    const before = { ...st };
    expect(drawn()).toEqual(drawn());
    expect(st).toEqual(before);
  });

  it("the picker's and the eraser's marks only while that tool is on, also when it's held for a moment", () => {
    const overlay = { ...emptyOverlay, pickerHighlight: { kind: "stitch" as const, cell: 1, key: 1 }, eraseHighlight: [], eraseKnots: [] };
    const marks = (o: Partial<EditorState>) => {
      const s = drawn({ overlay, ...o });
      return [s.pickerHighlight, s.eraseHighlight, s.eraseKnots].map((m) => m !== null);
    };
    expect(marks({ tool: "pencil" })).toEqual([false, false, false]);
    expect(marks({ tool: "picker" })).toEqual([true, false, false]);
    expect(marks({ tool: "eraser" })).toEqual([false, true, true]);
    expect(marks({ tool: "eraser", momentaryTool: "picker" })).toEqual([true, false, false]);
  });

  it("the image behind once it's loaded and shown, with its edit frame and buttons as given", () => {
    const u: UnderlayData = { image: "img:1", imageW: 100, imageH: 100, crop: { x: 0, y: 0, w: 100, h: 100 }, rect: { x: 2, y: 2, w: 5, h: 5 }, opacity: 0.5, behind: true, visible: true, tool: "move" };
    const underlayImage = {} as HTMLImageElement;
    expect(drawn({ underlay: u }).underlay).toBeNull();
    expect(drawn({ underlay: { ...u, visible: false }, underlayImage }).underlay).toBeNull();
    expect(drawn({ underlay: u, underlayImage }).underlay).toEqual({ image: underlayImage, crop: u.crop, rect: u.rect, opacity: 0.5, rotation: 0, editing: false });
    expect(drawn({ underlay: { ...u, behind: false, rotation: 5 }, underlayImage }).underlay).toMatchObject({ rotation: 5, editing: true });
    const handles: UnderlayHandles = { frame: block, buttons: [{ x: 1, y: 2, dir: 1 }] };
    expect(drawn({}, handles)).toMatchObject({ underlayFrame: block, underlayButtons: handles.buttons });
  });

  it("one entry stands out only with highlighting on and an entry chosen", () => {
    expect(drawn({ highlight: false, activeEntry: 2 }).highlight).toBeNull();
    expect(drawn({ highlight: true, activeEntry: 0 }).highlight).toBeNull();
    expect(drawn({ highlight: true, activeEntry: 2 }).highlight).toBe(2);
  });

  it("Autofill in its own view, else as the chart's; nothing of it while another tool is held", () => {
    expect(drawn({ match: review, view: "symbols" }).match!.view).toBe("symbols");
    expect(drawn({ match: review, view: "color" }).match!.view).toBe("both");
    expect(drawn({ match: review, view: "symbols", matchView: "both" }).match!.view).toBe("both");
    expect(drawn({ match: review, momentaryTool: "picker" }).match).toBeNull();
  });
});

describe("Autofill on the canvas", () => {
  it("picking: the block under the pointer, if any", () => {
    expect(matchScene(null, "both", false)).toBeNull();
    expect(matchScene({ phase: "pick", hover: null }, "both", false)).toBeNull();
    expect(matchScene({ phase: "pick", hover: block }, "both", false)).toEqual({ block, chosen: false, ghosts: null, view: "both" });
  });

  it("review: the block and its proposals, which peeking hides", () => {
    expect(matchScene(review, "symbols", false)).toEqual({ block, chosen: true, ghosts, view: "symbols" });
    expect(matchScene(review, "symbols", true)).toEqual({ block, chosen: true, ghosts: null, view: "symbols" });
  });
});

describe("the chart checks on the canvas", () => {
  const f = (id: string, ...cells: number[]): Finding => ({ id, check: "holes", cells });
  const checks = (o: Partial<ChecksState> = {}): ChecksState => ({ findings: [f("a", 1), f("b", 2, 3), f("c", 4)], ignored: [], current: -1, revision: 0, ...o });

  it("nothing when not run, or with nothing left to show", () => {
    expect(checksScene(null)).toBeNull();
    expect(checksScene(checks({ findings: [] }))).toBeNull();
    expect(checksScene(checks({ ignored: ["a", "b", "c"] }))).toBeNull();
  });

  it("every finding not ignored, and the current one of those", () => {
    expect(checksScene(checks())).toEqual({ all: [[1], [2, 3], [4]], current: null });
    expect(checksScene(checks({ ignored: ["a"], current: 0 }))).toEqual({ all: [[2, 3], [4]], current: [2, 3] });
  });
});
