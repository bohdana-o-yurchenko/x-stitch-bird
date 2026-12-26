// What the tests of things typed by hand share: the account, and picking a day.
import { expect, type Page, type BrowserContext } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { type ItemKindId } from "../../src/core/items/items";
import { signedInAccount } from "./account";

export async function account(context: BrowserContext, server = new SyncServer()) {
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context, { server });
  return server;
}
export const stored = (server: SyncServer, kind: ItemKindId) => [...server.items(kind).values()] as unknown as Record<string, unknown>[];
/** A day of the month before this one, as "YYYY-MM-DD" and as the time a project keeps for it (noon). */
export function lastMonth(day: number) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setMonth(d.getMonth() - 1, day);
  const two = (n: number) => String(n).padStart(2, "0");
  return { day: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(day)}`, at: d.getTime() };
}
/** Picks a day in a date field's calendar, which opens on this month (or on the value's). */
export async function pick(page: Page, testId: string, day: string) {
  await page.getByTestId(testId).click();
  const calendar = page.getByTestId(`${testId}-calendar`);
  const cell = calendar.locator(`[data-day="${day}"]:not([data-outside])`);
  if (!(await cell.count())) await calendar.getByRole("button", { name: "Previous month" }).click();
  await cell.click();
  await expect(calendar).toHaveCount(0);
}
