import { expect, test } from "@playwright/test";
import { exportAction, localRecords, openEditor } from "./helpers";
import { signedInAccount } from "./account";

/* "Does your app read it?" (SPEC §15.51): the page, signed out, and the tip after the first .oxs export. */

test("the check page: a file per tab, the chart and the list pick each other, marks kept, results after the last", async ({ page }) => {
  await page.goto("/en/check?file=pk");
  await page.evaluate(() => localStorage.removeItem("xbird.readerChecks"));
  await page.reload();
  await expect(page.getByTestId("check-tab-pk")).toHaveAttribute("aria-current", "true");
  // signed out, ☰ holds the pages open to everyone
  await page.getByTestId("pages-menu").getByRole("button").click();
  await expect(page.getByRole("menuitem", { name: /^Privacy/ })).toBeVisible();
  for (const name of ["Stitches", "App check"]) await expect(page.getByRole("menuitem", { name, exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  // each tab downloads its own file
  for (const [kind, name] of [["oxs", "ptashechka-check.oxs"], ["pdf", "ptashechka-check-chart.pdf"], ["pk", "ptashechka-check-pattern-keeper.pdf"]]) {
    await page.getByTestId(`check-tab-${kind}`).click();
    const download = page.waitForEvent("download");
    await page.getByTestId("check-download").click();
    expect((await download).suggestedFilename()).toBe(name);
  }
  // a number on the chart opens its item in the list, and back
  await page.getByTestId("check-area-7").click();
  await expect(page.getByTestId("check-item-7")).toHaveAttribute("aria-current", "true");
  await page.getByTestId("check-item-12").click();
  await expect(page.getByTestId("check-area-12")).toHaveAttribute("aria-pressed", "true");
  // marked with issues, with a note; "all good" moves on to the next one not marked
  await page.getByTestId("check-issue").click();
  await page.getByTestId("check-note").fill("one strand only");
  await page.getByTestId("check-app").fill("Pattern Keeper (Android)");
  await page.getByTestId("check-item-1").click();
  await page.getByTestId("check-ok").click();
  await expect(page.getByTestId("check-item-2")).toHaveAttribute("aria-current", "true");
  // kept in this browser (its local database — written a moment after the tap, B68)
  await expect.poll(async () => Object.keys((await localRecords<{ marks: object }>(page, "check"))[0]?.marks ?? {}).length).toBe(2);
  await page.reload();
  await expect(page.getByTestId("check-app")).toHaveValue("Pattern Keeper (Android)");
  await expect(page.getByTestId("check-progress")).toContainText("2 of 26");
  // the rest all good: after the last one, the results
  await page.getByTestId("check-item-2").click();
  for (let n = 0; n < 24; n++) await page.getByTestId("check-ok").click();
  const results = page.getByTestId("check-results-dialog");
  await expect(results).toContainText("Pattern Keeper (Android): 25 of 26 fine.");
  // what the one with issues has in common with others: Anchor, and blends — each half failing
  await expect(results).toContainText(/Issues with (Anchor threads|blends): 1 of 2/);
  await expect(results).toContainText("blend 1 DMC 321 + 1 Anchor 403 — trackedone strand only");
  await page.getByRole("button", { name: "Close" }).click();
  // cleared: the marks go, the app's name stays
  await page.getByTestId("check-more").click();
  await page.getByTestId("check-clear").click();
  await page.getByRole("dialog").getByRole("button", { name: "Clear" }).click();
  await expect(page.getByTestId("check-progress")).toContainText("0 of 26");
  await expect(page.getByTestId("check-app")).toHaveValue("Pattern Keeper (Android)");
});

test("the first .oxs export: a tip on checking your app, once; ☰ leads to the check", async ({ page }) => {
  await openEditor(page);
  await page.evaluate(() => localStorage.removeItem("xbird.tipSeen.oxsCheck"));
  const save = async () => {
    const download = page.waitForEvent("download");
    await exportAction(page, "Open Cross Stitch file (.oxs)");
    await download;
  };
  await save();
  const guide = page.getByTestId("guide");
  await expect(guide).toContainText("Will your app read this .oxs?");
  await expect(page.getByRole("menuitem", { name: "App check", exact: true })).toBeVisible();
  const opened = page.context().waitForEvent("page");
  await guide.getByTestId("guide-link").click();
  await expect(await opened).toHaveURL(/\/en\/check\?file=oxs$/);
  await guide.getByRole("button", { name: "Got it" }).click();
  await expect(guide).toHaveCount(0);
  await save();
  await page.waitForTimeout(500);
  await expect(guide).toHaveCount(0);
});

test("the editor menu opens the check page in the same tab", async ({ page }) => {
  await openEditor(page);
  await page.locator('[data-guide="app-menu"]').getByRole("button").click();
  await page.getByRole("menuitem", { name: "App check", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/check$/);
  await expect(page.getByTestId("check-tab-pk")).toBeVisible();
  expect(page.context().pages()).toHaveLength(1);
});

test("signed in: the page is a tab of the top bar; the .oxs can be checked in several apps, kept in the account", async ({ page }) => {
  const account = await signedInAccount(page.context());
  await page.goto("/en/check?file=oxs");
  await expect(page.getByRole("link", { name: "App check" })).toHaveAttribute("aria-current", "page");
  // no "sign in to keep several" — and no suggestions on the app's name
  await expect(page.getByText(/Sign in.*to keep checks of several apps/)).toHaveCount(0);
  await expect(page.getByTestId("check-app")).not.toHaveAttribute("list");
  await page.getByTestId("check-app").fill("Хрестики");
  await page.getByTestId("check-item-1").click();
  await page.getByTestId("check-ok").click();
  await expect.poll(() => [...account.server.items("check").values()].at(-1)).toMatchObject({ kind: "oxs", app: "Хрестики", marks: { dmc310: { v: "ok" } } });
  // another app, alongside
  await page.getByTestId("check-new").click();
  await page.getByTestId("check-app").fill("Ruta Stitch");
  const runs = page.getByRole("navigation", { name: "Your checks" });
  await expect(runs.getByRole("button").filter({ hasText: "Хрестики" })).toContainText("1/75");
  await expect(runs.getByRole("button").filter({ hasText: "Ruta Stitch" })).toContainText("0/75");
  await expect(page.getByTestId("check-problem")).toHaveCount(0);
});

test("signed in, the account can't be reached: said so, marks kept on this device — not asked to sign in", async ({ page }) => {
  await signedInAccount(page.context());
  await page.route("**/api/sync/pull*", (r) => r.fulfill({ status: 500, body: "" }));
  await page.goto("/en/check?file=oxs");
  await expect(page.getByTestId("check-problem")).toContainText("can't be reached in your account");
  await expect(page.getByText(/Sign in.*to keep checks of several apps/)).toHaveCount(0);
  await page.getByTestId("check-item-2").click();
  await page.getByTestId("check-ok").click();
  // on this device (the account's database here) before the reload
  await expect.poll(async () => Object.keys((await localRecords<{ marks: object }>(page, "check", "xbird-u-u"))[0]?.marks ?? {}).length).toBe(1);
  await page.reload();
  await expect(page.getByTestId("check-progress")).toContainText("1 of 75");
});

test("the chart's cloth is the look's, another one when the look changes; “Check another app” is as wide as the rows (redesign 4b, M3, T2)", async ({ page, context }) => {
  await signedInAccount(context);
  await page.goto("/en/check");
  /** The chart's cloth: what most of its first cells are, and the token. */
  const cloth = () => page.getByTestId("check-chart").locator("canvas").evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext("2d")!.getImageData(0, 0, 60, 60).data, n: Record<string, number> = {};
    for (let i = 0; i < d.length; i += 4) {
      const hex = `#${[d[i]!, d[i + 1]!, d[i + 2]!].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
      n[hex] = (n[hex] ?? 0) + 1;
    }
    return [Object.entries(n).sort((a, b) => b[1] - a[1])[0]![0], getComputedStyle(document.documentElement).getPropertyValue("--chart-cloth").trim()];
  });
  const light = await cloth();
  expect(light[0]).toBe("#e0eac9");
  expect(light[0]).toBe(light[1]);
  await page.evaluate(() => (document.documentElement.dataset.theme = "550-dark"));
  await expect.poll(async () => (await cloth())[0]).toBe("#cfc7e3");
  // one check saved: another can be begun
  await page.getByTestId("check-app").fill("Ruta Stitch");
  await page.getByTestId("check-item-1").click();
  await page.getByTestId("check-ok").click();
  const another = page.getByTestId("check-new"), run = page.getByRole("button", { name: /^Ruta Stitch/ }).first();
  await expect(another).toBeVisible();
  const [a, r] = [(await another.boundingBox())!, (await run.locator("xpath=ancestor-or-self::*[contains(@class,'item') or contains(@class,'row')][1]").boundingBox())!];
  expect([Math.round(a.x), Math.round(a.width)]).toEqual([Math.round(r.x), Math.round(r.width)]);
});
