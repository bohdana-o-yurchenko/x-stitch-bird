import { describe, expect, it } from "vitest";
import { featureLevel, featureLevels, FEATURES, NOBODY, type Audience, type Who } from "./access";

const who = (o: Partial<Who> = {}): Who => ({ signedIn: true, admin: false, plan: "free", grants: [], ...o });

describe("who may use a feature (SPEC §15.68)", () => {
  it("a granted feature: only those given it and admins; others signed in keep reading their own; signed out, nothing", () => {
    expect(FEATURES.stash.for).toBe("grant");
    expect(featureLevel("stash", who({ grants: ["stash"] }))).toBe("use");
    expect(featureLevel("stash", who({ admin: true }))).toBe("use");
    expect(featureLevel("stash", who({ plan: "pro" }))).toBe("read");
    expect(featureLevel("stash", who({ grants: ["projects"] }))).toBe("read");
    expect(featureLevel("stash", NOBODY)).toBe("none");
  });

  it("every audience, as one line of FEATURES would set it", () => {
    const f = FEATURES as Record<string, { for: Audience; keepsData: boolean }>;
    const was = { ...f.stash! };
    const cases: [Audience, Who, string][] = [
      ["everyone", NOBODY, "use"],
      ["signedIn", NOBODY, "none"],
      ["signedIn", who(), "use"],
      ["pro", who(), "read"],
      ["pro", who({ plan: "pro" }), "use"],
      ["admin", who({ plan: "pro" }), "read"],
      ["admin", who({ admin: true }), "use"],
    ];
    try {
      for (const [audience, w, level] of cases) {
        f.stash = { for: audience, keepsData: true };
        expect([audience, featureLevel("stash", w)]).toEqual([audience, level]);
      }
      f.stash = { for: "pro", keepsData: false };
      expect(featureLevel("stash", who())).toBe("none");
    } finally {
      f.stash = was;
    }
  });

  it("the browser gets every feature's level", () => {
    expect(featureLevels(who({ grants: ["projects"] }))).toEqual({ stash: "read", projects: "use", design: "none", stitch: "none" });
  });

  it("roles (SPEC §15.79): given by hand, nothing kept without them; admins have both", () => {
    expect(featureLevels(who({ grants: ["stitch"] }))).toMatchObject({ design: "none", stitch: "use" });
    expect(featureLevels(who({ admin: true }))).toMatchObject({ design: "use", stitch: "use" });
  });
});
