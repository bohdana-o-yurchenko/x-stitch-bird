import { describe, expect, it, vi } from "vitest";

vi.mock("@/persistence", () => ({
  account: { signedIn: true },
  accountPictureApi: {},
  accountItems: () => ({ list: async () => [], save: async () => true, remove: async () => true, change: async () => true }),
}));
vi.mock("@/persistence/blobs", () => ({ imageId: async () => "img:x" }));
vi.mock("@/platform/images", () => ({}));

await import("../../tests/support/memoryAccount");
const { stashStore } = await import("./stash");
const { wantsStore } = await import("./wants");
const { projectsStore } = await import("./projects");
const { getColour, getFabric, orderFabric, unwant, wantColour, wantFabric } = await import("./orders");
const { newProject } = await import("@/core/projects/projects");

const stash = () => [...stashStore.get().items!.values()];
const wants = () => [...wantsStore.get().items!.values()];

describe("bought or ordered; the shopping list by hand (BACKLOG B61)", () => {
  it("bought goes straight into the stash, ordered goes on its way with its date; either takes it off the list; undo", async () => {
    stashStore.load("u1");
    wantsStore.load("u1");
    projectsStore.load("u1");
    await vi.waitFor(() => expect(stashStore.get().items && wantsStore.get().items).toBeTruthy());

    const listed = await wantColour("dmc:310", "thread", "skeins", 2);
    expect(wants()).toEqual([expect.objectContaining({ ref: "dmc:310", unit: "skeins", n: 2 })]);
    await listed!();
    expect(wants()).toEqual([]);

    await wantColour("dmc:310", "thread", "skeins", 2);
    const bought = await getColour("buy", "dmc:310", "thread", { skeins: 2 });
    expect(stash()).toEqual([expect.objectContaining({ ref: "dmc:310", skeins: 2, metres: 0 })]);
    expect(stash()[0]).not.toHaveProperty("ordered");
    expect(wants()).toEqual([]);
    await bought!();
    expect(stash()).toEqual([]);
    expect(wants()).toHaveLength(1);

    const before = Date.now();
    await getColour("order", "dmc:310", "thread", { skeins: 1 });
    expect(stash()[0]).toMatchObject({ skeins: 0, ordered: { skeins: 1 } });
    expect(stash()[0]!.orderedAt).toBeGreaterThanOrEqual(before);
    expect(wants()).toEqual([]);
  });

  it("fabric: a piece on the list, bought for no project — in the stash, off the list; unlisting undone", async () => {
    await wantFabric("fabric:z", 35, 50);
    const w = wants().find((x) => x.what === "fabric")!;
    await getFabric("buy", null, "fabric:z", 35, 50, w.id);
    expect(stash().find((i) => i.what === "fabric")).toMatchObject({ ref: "fabric:z", w: 35, h: 50 });
    expect(stash().find((i) => i.what === "fabric")).not.toHaveProperty("ordered");
    expect(wants().some((x) => x.what === "fabric")).toBe(false);

    await wantFabric("fabric:z", 25, 35);
    const off = await unwant(wants().find((x) => x.what === "fabric")!.id);
    expect(wants().some((x) => x.what === "fabric")).toBe(false);
    await off!();
    expect(wants().some((x) => x.what === "fabric")).toBe(true);
  });

  it("for a project: bought from its list, what it lacked is pinned to it; a piece becomes its piece", async () => {
    await projectsStore.put(newProject("pat", "Маки", 1));
    const id = [...projectsStore.get().items!.keys()][0]!;
    await getColour("buy", "dmc:666", "thread", { skeins: 1 }, { id, short: 3 });
    expect(projectsStore.get().items!.get(id)!.pins).toEqual({ "dmc:666": 3 });
    await orderFabric(id, "fabric:q", 50, 70);
    const piece = projectsStore.get().items!.get(id)!.piece!;
    expect(stashStore.get().items!.get(piece)).toMatchObject({ ordered: true, w: 50, h: 70 });
    expect(await unwant("want:nothing")).toBeNull();
  });
});

