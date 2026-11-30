import { afterEach, describe, expect, it, vi } from "vitest";
import { FONTS } from "../../tests/support/otherAppChart";
import { translateEn } from "../../tests/support/fixtures";
import { account } from "@/persistence/cloud/accountPatterns";

/* "Does your app read it?" outside the editor (SPEC §15.51): the test charts, their files, where checks are kept. */
const files = vi.hoisted(() => ({ got: [] as { name: string; data: unknown }[] }));
vi.mock("@/platform/files", async (orig) => ({ ...(await orig<object>()), downloadFile: (name: string, data: unknown) => void files.got.push({ name, data }) }));
vi.mock("./actions/importExport", async (orig) => ({ ...(await orig<object>()), pdfFonts: async () => FONTS }));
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

  it("checks are kept in this browser signed out (one per kind), in the account signed in (several)", () => {
    expect(checkStore(false).many).toBe(false);
    expect(account.signedIn).toBe(false);
    expect(checkStore(true).many).toBe(true);
    expect(account.signedIn).toBe(true);
    expect(newCheckId()).toMatch(/^[a-z0-9]{6,10}$/);
  });

  it("each kind's file downloads under its own name: the .oxs as text, the PDFs as PDFs", async () => {
    for (const kind of ["oxs", "pk", "pdf"] as const) await downloadCheckFile(kind, translateEn);
    expect(files.got.map((f) => f.name)).toEqual(["ptashechka-check.oxs", "ptashechka-check-pattern-keeper.pdf", "ptashechka-check-chart.pdf"]);
    expect(String(files.got[0]!.data)).toContain("<chart>");
    for (const f of files.got.slice(1)) expect((f.data as Blob).type).toBe("application/pdf");
  }, 60000);
});
