import { describe, expect, it, vi } from "vitest";
import { newProject, type Project } from "@/core/projects/projects";
import { projectOrder } from "@/core/projects/plan";

vi.mock("@/persistence", () => ({
  account: { signedIn: true },
  accountPictureApi: {},
  accountItems: () => ({ list: async () => [], save: async () => true, remove: async () => true, change: async () => true }),
}));
vi.mock("@/persistence/blobs", () => ({ imageId: async () => "img:x" }));
vi.mock("@/platform/images", () => ({}));

const { projectsStore } = await import("./projects");
const { stashStore } = await import("./stash");
const { changeStatus, moveProject, nudge, setFocus } = await import("./queue");

const order = () => [...projectsStore.get().items!.values()].sort(projectOrder).map((p) => `${p.name}:${p.status}`);

describe("the queue (SPEC §15.73, §15.77)", () => {
  it("statuses in order; moved before another of its status; up and down; a new status at its end; undo", async () => {
    projectsStore.load("u1");
    stashStore.load("u1");
    await vi.waitFor(() => expect(projectsStore.get().items).not.toBeNull());
    const make = async (name: string, o: Partial<Project>, at: number) => projectsStore.put({ ...newProject("pat", name, at), ...o });
    await make("A", { status: "planned", rank: 10 }, 1);
    await make("B", { status: "planned", rank: 20 }, 2);
    await make("S", { status: "active", rank: 99 }, 3);
    await make("G", { status: "gathered", rank: 1 }, 4);
    await make("P", { status: "paused", rank: 500 }, 5);
    await make("W", {}, 6);
    expect(order()).toEqual(["S:active", "P:paused", "A:planned", "B:planned", "G:gathered", "W:wish"]);
    const id = (n: string) => [...projectsStore.get().items!.values()].find((p) => p.name === n)!.id;

    await changeStatus(id("W"), "planned");
    expect(order()).toEqual(["S:active", "P:paused", "A:planned", "B:planned", "W:planned", "G:gathered"]);
    await moveProject(id("W"), id("A"));
    expect(order()).toEqual(["S:active", "P:paused", "W:planned", "A:planned", "B:planned", "G:gathered"]);
    // before one of another status: to the end of its own
    await moveProject(id("W"), id("G"));
    expect(order()).toEqual(["S:active", "P:paused", "A:planned", "B:planned", "W:planned", "G:gathered"]);
    await moveProject(id("W"), id("A"));
    const undo = await nudge(id("W"), 1);
    expect(order()).toEqual(["S:active", "P:paused", "A:planned", "W:planned", "B:planned", "G:gathered"]);
    await undo!();
    expect(order()).toEqual(["S:active", "P:paused", "W:planned", "A:planned", "B:planned", "G:gathered"]);
    await changeStatus(id("A"), "gathered");
    expect(order()).toEqual(["S:active", "P:paused", "W:planned", "B:planned", "G:gathered", "A:gathered"]);
    await changeStatus(id("B"), "active");
    expect(order()).toEqual(["S:active", "B:active", "P:paused", "W:planned", "G:gathered", "A:gathered"]);
  });

  it("in focus: only stitching, at most 3 (a 4th names one to leave); pausing takes the star off", async () => {
    const id = (n: string) => [...projectsStore.get().items!.values()].find((p) => p.name === n)!.id;
    const star = (n: string) => !!projectsStore.get().items!.get(id(n))!.starred;
    for (const [n, at] of [["F1", 11], ["F2", 12], ["F3", 13], ["F4", 14]] as const) await projectsStore.put({ ...newProject("pat", n, at), status: "active" });
    expect(await setFocus(id("G"), true)).toBeNull();
    for (const n of ["F1", "F2", "F3"]) await setFocus(id(n), true);
    expect(await setFocus(id("F4"), true)).toBe("full");
    expect(star("F4")).toBe(false);
    const undo = await setFocus(id("F4"), true, id("F2"));
    expect([star("F1"), star("F2"), star("F3"), star("F4")]).toEqual([true, false, true, true]);
    await (undo as () => Promise<boolean>)();
    expect([star("F2"), star("F4")]).toEqual([true, false]);
    await changeStatus(id("F1"), "paused");
    expect(star("F1")).toBe(false);
  });
});
