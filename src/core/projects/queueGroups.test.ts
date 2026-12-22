import { describe, expect, it } from "vitest";
import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import { readiness } from "./queueGroups";

const p = (id: string, status = "planned") => ({ id, status }) as unknown as Project;
/** A plan with `short` colours lacking from the stash; `needs` false: materials not known. */
const plan = (short: number, needs = true, status = "planned") =>
  ({ project: { needs: needs ? {} : null, status }, threads: Array.from({ length: short }, () => ({ short: true })), beads: [], extras: [] }) as unknown as ProjectPlan;
const ids = (list: ReturnType<typeof readiness>) => Object.fromEntries(list.map((g) => [g.key, g.items.map((x) => x.id)]));

describe("projects by readiness", () => {
  it("gathered, missing the fewest first, materials unknown, finished", () => {
    const list = [p("a"), p("b"), p("c"), p("d"), p("e", "done")];
    const plans = new Map([["a", plan(2)], ["b", plan(0)], ["c", plan(1)], ["d", plan(0, false)], ["e", plan(3, true, "done")]]);
    expect(ids(readiness(list, plans))).toEqual({ all: ["b"], missing: ["c", "a"], unknown: ["d"], done: ["e"] });
    expect(readiness(list, plans).map((g) => g.status)).toEqual([undefined, undefined, undefined, "done"]);
  });

  it("no projects: four empty groups", () => expect(ids(readiness([], new Map()))).toEqual({ all: [], missing: [], unknown: [], done: [] }));

  it("equals keep the order they came in; a project with no plan is unknown", () => {
    const plans = new Map([["a", plan(1)], ["b", plan(1)]]);
    expect(ids(readiness([p("b"), p("a"), p("z")], plans))).toEqual({ all: [], missing: ["b", "a"], unknown: ["z"], done: [] });
  });
});
