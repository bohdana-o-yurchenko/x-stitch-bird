import { describe, expect, it } from "vitest";
import { isRoleId, NOBODY, roleLevel, roleLevels, rolesOf, type Who } from "./access";

const who = (o: Partial<Who> = {}): Who => ({ signedIn: true, admin: false, plan: "free", grants: [], ...o });

describe("roles (SPEC §15.68, §15.79)", () => {
  it("given by hand: each one only to whom it's given; none given — designing; signed out, none", () => {
    expect(rolesOf(who({ grants: ["stitch"] }))).toEqual(["stitch"]);
    expect(rolesOf(who({ grants: ["design", "stitch"] }))).toEqual(["design", "stitch"]);
    expect(rolesOf(who())).toEqual(["design"]);
    expect(rolesOf(who({ plan: "pro" }))).toEqual(["design"]);
    expect(rolesOf(NOBODY)).toEqual([]);
  });

  it("an admin: both when none is given — just the ones given otherwise, as anyone", () => {
    expect(rolesOf(who({ admin: true }))).toEqual(["design", "stitch"]);
    expect(rolesOf(who({ admin: true, grants: ["design"] }))).toEqual(["design"]);
    expect(rolesOf(who({ admin: true, grants: ["stitch"] }))).toEqual(["stitch"]);
  });

  it("stitching: all of it with Pro, looking and removing without; designing needs no plan; without a role, nothing", () => {
    expect(roleLevel("stitch", who({ grants: ["stitch"], plan: "pro" }))).toBe("use");
    expect(roleLevel("stitch", who({ grants: ["stitch"] }))).toBe("read");
    expect(roleLevel("design", who({ grants: ["design"] }))).toBe("use");
    expect(roleLevel("stitch", who({ grants: ["design"], plan: "pro" }))).toBe("none");
    expect(roleLevel("stitch", who({ admin: true, grants: ["design"] }))).toBe("none");
    expect(roleLevel("stitch", NOBODY)).toBe("none");
    expect(roleLevel("design", who({ grants: ["stitch"] }))).toBe("none");
  });

  it("the browser gets every role's level", () => {
    expect(roleLevels(who({ grants: ["stitch"], plan: "pro" }))).toEqual({ design: "none", stitch: "use" });
    expect(roleLevels(who())).toEqual({ design: "use", stitch: "none" });
    expect(roleLevels(who({ admin: true }))).toEqual({ design: "use", stitch: "read" });
    expect(roleLevels(who({ admin: true, plan: "pro" }))).toEqual({ design: "use", stitch: "use" });
  });

  it("the old features (My stash, Projects) are no roles", () => {
    expect(["design", "stitch", "stash", "projects", "toString"].map(isRoleId)).toEqual([true, true, false, false, false]);
  });
});
