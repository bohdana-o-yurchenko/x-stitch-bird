import { describe, expect, it } from "vitest";
import { accountNewer } from "./accountNewer";

describe("the account has a newer copy of a pattern", () => {
  it("none here: fetched", () => {
    expect(accountNewer(undefined, null, { rev: 1, updatedAt: 10 })).toBe(true);
  });

  it("this device's own save, come back stamped by the server's later clock: not fetched again", () => {
    expect(accountNewer(5, { rev: 3 }, { rev: 3, updatedAt: 9 })).toBe(false);
  });

  it("a later revision, saved elsewhere: fetched", () => {
    expect(accountNewer(5, { rev: 3 }, { rev: 4, updatedAt: 9 })).toBe(true);
  });

  it("no revision to go by (an older server, one never taken from the account): by the times", () => {
    expect(accountNewer(5, null, { updatedAt: 9 })).toBe(true);
    expect(accountNewer(5, { rev: null }, { rev: 2, updatedAt: 9 })).toBe(true);
    expect(accountNewer(9, null, { rev: 2, updatedAt: 9 })).toBe(false);
  });

  it("never over changes not sent yet", () => {
    expect(accountNewer(5, { rev: 3, pending: true }, { rev: 4, updatedAt: 9 })).toBe(false);
  });
});
