import { afterEach, describe, expect, it, vi } from "vitest";
import { FONTS } from "../../tests/support/otherAppChart";
import { translateEn } from "../../tests/support/fixtures";
import { account } from "@/persistence/cloud/accountPatterns";

/* "Does your app read it?" outside the editor (SPEC §15.51): the test charts, their files, where checks are kept. */
const files = vi.hoisted(() => ({ got: [] as { name: string; data: unknown }[] }));
vi.mock("@/platform/files", async (orig) => ({ ...(await orig<object>()), downloadFile: (name: string, data: unknown) => void files.got.push({ name, data }) }));
vi.mock("./actions/importExport", async (orig) => ({ ...(await orig<object>()), pdfFonts: async () => FONTS }));
await import("../../tests/support/memoryAccount");
const { accountSync } = await import("./sync/account");
const { checkStore, checkSuite, downloadCheckFile, newCheckId } = await import("./readerChecks");

afterEach(() => {
  files.got.length = 0;
  account.signedIn = false;
});

describe("the reader check's helpers", () => {
  it("a kind's test chart is made once", () => {
    expect(checkSuite("oxs")).toBe(checkSuite("oxs"));
    expect(checkSuite("oxs").items).toHaveLength(75);
  });

  it("checks are records: signed out one per kind (a new one replaces it), signed in several (B68)", async () => {
    const check = (id: string, kind: "oxs" | "pk") => ({ id, kind, app: "App", marks: {}, updated: 1 });
    await accountSync.use(null);
    const guest = checkStore(null);
    expect(guest.many).toBe(false);
    await guest.save(check("a1", "oxs"));
    await guest.save(check("a2", "oxs"));
    await guest.save(check("b1", "pk"));
    expect((await guest.list())!.map((c) => c.id).sort()).toEqual(["a2", "b1"]);
    await accountSync.use("u1");
    const mine = checkStore("u1");
    expect(mine.many).toBe(true);
    await mine.save(check("c1", "oxs"));
    await mine.save(check("c2", "oxs"));
    expect((await mine.list())!.map((c) => c.id)).toEqual(expect.arrayContaining(["c1", "c2"]));
    expect(newCheckId()).toMatch(/^[a-z0-9]{6,10}$/);
  });

  it("each kind's file downloads under its own name: the .oxs as text, the PDFs as PDFs", async () => {
    for (const kind of ["oxs", "pk", "pdf"] as const) await downloadCheckFile(kind, translateEn);
    expect(files.got.map((f) => f.name)).toEqual(["ptashechka-check.oxs", "ptashechka-check-pattern-keeper.pdf", "ptashechka-check-chart.pdf"]);
    expect(String(files.got[0]!.data)).toContain("<chart>");
    for (const f of files.got.slice(1)) expect((f.data as Blob).type).toBe("application/pdf");
  }, 60000);
});
