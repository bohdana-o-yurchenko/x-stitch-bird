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
const { changeStatus, moveProject, nudge } = await import("./queue");

const order = () => [...projectsStore.get().items!.values()].sort(projectOrder).map((p) => `${p.name}:${p.status}`);

describe("the queue (SPEC §15.73)", () => {
  it("planned goes to the end; moved before another; up and down within its group; into and out of the queue; undo", async () => {
    projectsStore.load("u1");
    stashStore.load("u1");
    await vi.waitFor(() => expect(projectsStore.get().items).not.toBeNull());
    const make = async (name: string, o: Partial<Project>, at: number) => projectsStore.put({ ...newProject("pat", name, at), ...o });
    await make("A", { status: "planned", rank: 10 }, 1);
    await make("B", { status: "planned", rank: 20 }, 2);
    await make("S", { status: "active", rank: 99 }, 3);
    await make("W", {}, 4);
    expect(order()).toEqual(["S:active", "A:planned", "B:planned", "W:wish"]);
    const id = (n: string) => [...projectsStore.get().items!.values()].find((p) => p.name === n)!.id;

    await changeStatus(id("W"), "planned");
    expect(order()).toEqual(["S:active", "A:planned", "B:planned", "W:planned"]);
    await moveProject(id("W"), "next", id("A"));
    expect(order()).toEqual(["S:active", "W:planned", "A:planned", "B:planned"]);
    const undo = await nudge(id("W"), 1);
    expect(order()).toEqual(["S:active", "A:planned", "W:planned", "B:planned"]);
    await undo!();
    expect(order()).toEqual(["S:active", "W:planned", "A:planned", "B:planned"]);
    await moveProject(id("B"), "wish", null);
    expect(order()).toEqual(["S:active", "W:planned", "A:planned", "B:wish"]);
    await moveProject(id("A"), "active", null);
    expect(order()).toEqual(["S:active", "A:active", "W:planned", "B:wish"]);
  });
});
