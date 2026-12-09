import { describe, expect, it, vi } from "vitest";
import { newProject, type Project } from "@/core/projects/projects";
import { projectOrder } from "@/core/projects/plan";

const server = vi.hoisted(() => ({ change: async (): Promise<boolean> => true }));
vi.mock("@/persistence", () => ({
  account: { signedIn: true },
  accountPictureApi: {},
  accountItems: () => ({ list: async () => [], save: async () => true, remove: async () => true, change: () => server.change() }),
}));
vi.mock("@/persistence/blobs", () => ({ imageId: async () => "img:x" }));
vi.mock("@/platform/images", () => ({}));

await import("../../tests/support/memoryAccount");
const { projectsStore } = await import("./projects");
const { stashStore } = await import("./stash");
const { cancelOrderOf, orderColour, orderFabric, receiveOrders } = await import("./orders");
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

describe("orders (SPEC §15.73, §15.87)", () => {
  const stash = () => [...stashStore.get().items!.values()];
  const start = async () => {
    projectsStore.load(null);
    stashStore.load(null);
    projectsStore.load("u2");
    stashStore.load("u2");
    await vi.waitFor(() => expect(stashStore.get().items && projectsStore.get().items).toBeTruthy());
    const p: Project = { ...newProject("pat", "A", 1), status: "kitting" };
    await projectsStore.put(p);
    return { id: p.id, project: () => projectsStore.get().items!.get(p.id)! };
  };

  it("the order is kept on this device at once (B68: the stash waits in the outbox, it doesn't wait for the account)", async () => {
    const { id, project } = await start();
    let answer: (ok: boolean) => void = () => {};
    server.change = () => new Promise((r) => (answer = r));
    const done = orderColour("dmc:310", "thread", { skeins: 1 }, { id, short: 4 });
    await vi.waitFor(() => expect(stash().map((i) => i.ordered)).toEqual([{ skeins: 1 }]));
    expect(project().pins).toEqual({ "dmc:310": 4 });
    await vi.waitFor(() => answer(false));
    await new Promise((r) => setTimeout(r));
    answer(false);
    expect(await done).not.toBeNull();
    expect(stash().map((i) => i.ordered)).toEqual([{ skeins: 1 }]);
    server.change = async () => true;
  });

  it("fabric: a piece on its way, the project's; received, it's here; cancelled, it's gone from both", async () => {
    const { id, project } = await start();
    await orderFabric(id, "fabric:x", 35, 50);
    const piece = stash().find((i) => i.what === "fabric");
    expect(piece).toMatchObject({ what: "fabric", w: 35, h: 50, ordered: true });
    expect(project().piece).toBe(piece!.id);
    await receiveOrders([piece!.id]);
    expect(stash().find((i) => i.id === piece!.id)).not.toHaveProperty("ordered");
    // what's here isn't an order: nothing to cancel
    expect(await cancelOrderOf(piece!.id)).toBeNull();
    await orderFabric(id, "fabric:x", 25, 35);
    const second = project().piece!;
    await cancelOrderOf(second);
    expect([stash().filter((i) => i.what === "fabric").length, project().piece]).toEqual([1, undefined]);
  });
});
