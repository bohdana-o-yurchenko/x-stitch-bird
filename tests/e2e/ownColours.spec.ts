import { expect, test } from "@playwright/test";
import { account, stored } from "./byHand";

// A fabric and a floss colour of one's own (SPEC §15.69, §15.28), each checked where the account keeps it.

test("a fabric of one's own is kept with the maker, line and count typed", async ({ page, context }) => {
  const server = await account(context);
  await page.goto("/en/fabrics");
  await page.getByTestId("fabric-add").click();
  const dialog = page.getByTestId("fabric-dialog");
  await dialog.getByLabel("Maker").fill("Home Weaver");
  await dialog.getByTestId("fabric-line").fill("Soft Linen");
  await dialog.getByLabel("Count").fill("30");
  await dialog.getByTestId("fabric-dmc-0").fill("310");
  await dialog.getByTestId("fabric-dmc-0").press("Tab");
  await dialog.getByTestId("fabric-save").click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => stored(server, "fabric")).toMatchObject([{ maker: "Home Weaver", line: "Soft Linen", count: 30 }]);
});

test("a floss colour of one's own is kept with its series", async ({ page, context }) => {
  const server = await account(context);
  await page.goto("/en/threads");
  await page.getByRole("button", { name: "+ Floss" }).click();
  const dialog = page.getByTestId("thread-dialog");
  await dialog.getByLabel("Brand").fill("Silk Road");
  await dialog.getByTestId("thread-series").fill("Gilded");
  await dialog.getByLabel("Code").fill("SR-7");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => stored(server, "floss")).toMatchObject([{ brand: "Silk Road", series: "Gilded", code: "SR-7" }]);
});

test("the numbered organizer's name can't be typed as a brand of one's own", async ({ page, context }) => {
  const server = await account(context);
  await page.goto("/en/threads");
  await page.getByRole("button", { name: "+ Floss" }).click();
  const dialog = page.getByTestId("thread-dialog");
  await dialog.getByLabel("Brand").fill("numbered organizer");
  await dialog.getByLabel("Code").fill("7");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(dialog).toContainText("This name is reserved for the numbered organizer. Pick another brand name.");
  expect(stored(server, "floss")).toEqual([]);
  // another name goes through, and is the only colour kept
  await dialog.getByLabel("Brand").fill("Silk Road");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => stored(server, "floss")).toMatchObject([{ brand: "Silk Road", code: "7" }]);
});
