import { describe, expect, it } from "vitest";
import { signInReturn } from "./signInReturn";

const here = "https://bird.example/en/projects?x=1";

describe("where Google leads back to (mobile 2.6)", () => {
  it("none asked: the page signed in from; a path: that page on this site", () => {
    expect(signInReturn(undefined, here)).toBe(here);
    expect(signInReturn("/en/start?sign-in=1", here)).toBe("https://bird.example/en/start?sign-in=1");
  });

  it("another site or the API is never a place to return to: the current page", () => {
    expect(signInReturn("https://evil.example/en/start", here)).toBe(here);
    expect(signInReturn("/api/auth/sign-out", here)).toBe(here);
    expect(signInReturn("//evil.example/x", here)).toBe(here);
  });
});
