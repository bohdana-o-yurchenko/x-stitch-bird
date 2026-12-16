import { describe, expect, it } from "vitest";
import { isRoleId, NOBODY, roleLevel, roleLevels, rolesOf, type Who } from "./access";

const who = (o: Partial<Who> = {}): Who => ({ signedIn: true, admin: false, plan: "free", grants: [], ...o });

describe("roles (SPEC §15.68, §15.79)", () => {
  it("the ones given, nothing more — none given, none (the server gives designing as a row); signed out, none", () => {
    expect(rolesOf(who({ grants: ["stitch"] }))).toEqual(["stitch"]);
    expect(rolesOf(who({ grants: ["design", "stitch"] }))).toEqual(["design", "stitch"]);
    expect(rolesOf(who())).toEqual([]);
    expect(rolesOf(who({ plan: "pro" }))).toEqual([]);
    expect(rolesOf(NOBODY)).toEqual([]);
  });

  it("an admin: just the ones given, as anyone", () => {
    expect(rolesOf(who({ admin: true }))).toEqual([]);
    expect(rolesOf(who({ admin: true, grants: ["design"] }))).toEqual(["design"]);
    expect(rolesOf(who({ admin: true, grants: ["stitch"] }))).toEqual(["stitch"]);
  });

  it("stitching and designing: all of it, Pro or not (Pro gives room); without a role, nothing", () => {
    expect(roleLevel("stitch", who({ grants: ["stitch"], plan: "pro" }))).toBe("use");
    expect(roleLevel("stitch", who({ grants: ["stitch"] }))).toBe("use");
    expect(roleLevel("design", who({ grants: ["design"] }))).toBe("use");
    expect(roleLevel("stitch", who({ grants: ["design"], plan: "pro" }))).toBe("none");
    expect(roleLevel("stitch", who({ admin: true, grants: ["design"] }))).toBe("none");
    expect(roleLevel("stitch", NOBODY)).toBe("none");
    expect(roleLevel("design", who({ grants: ["stitch"] }))).toBe("none");
  });

  it("the browser gets every role's level", () => {
    expect(roleLevels(who({ grants: ["stitch"], plan: "pro" }))).toEqual({ design: "none", stitch: "use" });
    expect(roleLevels(who({ grants: ["design"] }))).toEqual({ design: "use", stitch: "none" });
    expect(roleLevels(who({ admin: true, grants: ["design"] }))).toEqual({ design: "use", stitch: "none" });
    expect(roleLevels(who({ admin: true, grants: ["design", "stitch"], plan: "pro" }))).toEqual({ design: "use", stitch: "use" });
  });

  it("the old features (My stash, Projects) are no roles", () => {
    expect(["design", "stitch", "stash", "projects", "toString"].map(isRoleId)).toEqual([true, true, false, false, false]);
  });
});
