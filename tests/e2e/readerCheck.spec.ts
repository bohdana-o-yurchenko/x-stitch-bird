import { expect, test, type Locator, type Page } from "@playwright/test";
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
  await expect(page.getByTestId("check-item-7")).toHaveAttribute("aria-expanded", "true");
  await page.getByTestId("check-item-12").click();
  await expect(page.getByTestId("check-area-12")).toHaveAttribute("aria-pressed", "true");
  // marked with issues, with a note; "all good" moves on to the next one not marked
  await page.getByTestId("check-issue").click();
  await page.getByTestId("check-note").fill("one strand only");
  await page.getByTestId("check-app").fill("Pattern Keeper (Android)");
  await page.getByTestId("check-item-1").click();
  await page.getByTestId("check-ok").click();
  await expect(page.getByTestId("check-item-2")).toHaveAttribute("aria-expanded", "true");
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

test.describe("a row unfolds into its card where it stands (redesign 4b, R1)", () => {
  const open = async (page: Page) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/check?file=oxs");
    await expect(page.getByTestId("check-item-1")).toBeVisible();
  };
  const item = (page: Page, n: number) => page.getByTestId(`check-item-${n}`);
  const cards = (page: Page) => page.getByTestId("check-list").getByTestId("check-ok");
  const top = async (l: Locator) => Math.round((await l.boundingBox())!.y);
  /** The place of a thing in every frame while `act` is under way. */
  const track = async (page: Page, sel: string, act: () => Promise<unknown>) => {
    await page.evaluate((sel) => {
      const seen: number[] = [];
      Object.assign(window, { __seen: seen, __on: true });
      // as it is painted: after all that this frame moves
      const look = () => {
        requestAnimationFrame(() => {
          const { port1, port2 } = new MessageChannel();
          port1.onmessage = () => {
            const el = document.querySelector(sel);
            if (el) seen.push(el.getBoundingClientRect().top);
            if ((window as never as { __on: boolean }).__on) look();
          };
          port2.postMessage(0);
        });
      };
      look();
    }, sel);
    await act();
    await page.waitForTimeout(600);
    return page.evaluate(() => {
      const w = window as never as { __seen: number[]; __on: boolean };
      w.__on = false;
      return w.__seen;
    });
  };

  test("the list's top and the row pressed stay still; how it looks in the file is in view; never two at once", async ({ page }) => {
    await open(page);
    const first = await top(item(page, 1)), third = await top(item(page, 3));
    const seen = await track(page, "[data-testid=check-item-3]", () => item(page, 3).click());
    // only the card's own edge comes in over it
    expect(Math.max(...seen.map((y) => Math.abs(y - third)))).toBeLessThanOrEqual(14);
    expect(await top(item(page, 1))).toBe(first);
    await expect(page.getByTestId("check-list")).toContainText("In the file: <stitch>");
    await expect(page.getByTestId("check-list").getByText("Details")).toHaveCount(0);
    await item(page, 5).click();
    await expect(cards(page)).toHaveCount(1);
    await expect(item(page, 3)).toHaveAttribute("aria-expanded", "false");
    await item(page, 5).click();
    await expect(cards(page)).toHaveCount(0);
  });

  test("“All good”: the next one opens with the same button under the pointer, all the way down; what is under them does not jump", async ({ page }) => {
    await open(page);
    await item(page, 6).click();
    await page.waitForTimeout(500);
    const ok = page.getByTestId("check-ok"), at = await top(ok);
    const box = (await ok.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    for (let n = 7; n < 12; n++) {
      const below = await track(page, `[data-testid=check-item-${n + 4}]`, () => page.mouse.click(box.x + box.width / 2, box.y + box.height / 2));
      await expect(item(page, n)).toHaveAttribute("aria-expanded", "true");
      expect(Math.abs((await top(ok)) - at), `№ ${n}`).toBeLessThanOrEqual(1);
      // it goes one way, never there and back
      const steps = below.slice(1).map((y, i) => y - below[i]!).filter((d) => Math.abs(d) > 1);
      expect(new Set(steps.map(Math.sign)).size, `under № ${n}: ${below.map(Math.round).join(" ")}`).toBeLessThanOrEqual(1);
    }
    await expect(page.getByTestId("check-progress")).toContainText("5 of 75");
  });

  test("“Issues”: the button stays, the note unfolds in the card, Next goes on; the keyboard goes along", async ({ page }) => {
    await open(page);
    await item(page, 2).click();
    await page.waitForTimeout(500);
    const issue = page.getByTestId("check-issue"), at = await top(issue);
    await issue.click();
    await expect(page.getByTestId("check-note")).toBeVisible();
    expect(await top(issue)).toBe(at);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(item(page, 3)).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByTestId("check-ok")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(item(page, 4)).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByTestId("check-ok")).toBeFocused();
  });

  test("picked on the chart, the list goes to it; a row low in the list opens in view", async ({ page }) => {
    await open(page);
    await page.getByTestId("check-area-60").click();
    await expect(page.getByTestId("check-ok")).toBeInViewport({ ratio: 1 });
    await page.getByTestId("check-area-1").click();
    await expect(item(page, 1)).toBeInViewport({ ratio: 1 });
    await page.waitForTimeout(500);
    // the last row there is to see
    const list = (await page.getByTestId("check-list").boundingBox())!;
    await page.mouse.click(list.x + 120, list.y + list.height - 14);
    await page.waitForTimeout(500);
    await expect(page.getByTestId("check-issue")).toBeInViewport({ ratio: 1 });
  });

  test("a narrow window: the page scrolls, the list is as wide as it, the same button stays under the pointer", async ({ page }) => {
    await page.setViewportSize({ width: 720, height: 1000 });
    await page.goto("/en/check?file=oxs");
    await item(page, 3).click();
    await page.waitForTimeout(500);
    expect((await page.getByTestId("check-list").boundingBox())!.width).toBeGreaterThan(680);
    const ok = page.getByTestId("check-ok"), at = await top(ok);
    for (let n = 4; n < 7; n++) {
      await ok.click();
      await expect(item(page, n)).toHaveAttribute("aria-expanded", "true");
      await page.waitForTimeout(450);
      expect(Math.abs((await top(ok)) - at), `№ ${n}`).toBeLessThanOrEqual(1);
    }
  });

  test("less motion: the same places, at once", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await item(page, 6).click();
    const ok = page.getByTestId("check-ok"), at = await top(ok);
    await ok.click();
    await expect(item(page, 7)).toHaveAttribute("aria-expanded", "true");
    expect(Math.abs((await top(ok)) - at)).toBeLessThanOrEqual(1);
  });
});
