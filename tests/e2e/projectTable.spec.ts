import { deflateSync } from "node:zlib";
import { expect, test } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { createPattern } from "../../src/core/pattern/createPattern";
import { account, AIDA, floss, project } from "./demoAccount";

// A project's materials table: what's bought and ordered from it.

test("a project's table: Bought puts the colour in the stash, Ordered puts it on its way", async ({ page, context }) => {
  const { server } = await account(context, { projects: [floss()] });
  await page.goto("/en/projects/floss001");
  await page.getByTestId("tab-materials").click();
  const row = (code: string) => page.getByTestId("row-floss").filter({ hasText: `DMC ${code}` });
  await page.getByTestId("filter-buy").click();
  await row("310").getByTestId("bought").click();
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 3 });
  await row("321").getByTestId("order").click();
  await expect.poll(() => server.items("stash").get("stash:dmc:321")).toMatchObject({ ordered: { skeins: 2 } });
  await row("321").getByTestId("received").click();
  await expect.poll(() => server.items("stash").get("stash:dmc:321")).toMatchObject({ skeins: 2 });
});

test("a project's All and To buy: a code pressed is copied; any fabric has none to copy (redesign L19)", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await account(context, { projects: [floss(), floss({ id: "project:floss002", fabric: { from: "stash", ref: AIDA, name: "DMC Aida 14 ct · White" }, needs: { threads: [], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30, ref: AIDA }, manual: true } })] });
  // started: its materials are a tab of their own
  const open = async (id: string) => {
    await page.goto(`/en/projects/${id}`);
    await page.getByTestId("tab-materials").click();
    await expect(page.getByTestId("project-fabric")).toBeVisible();
  };
  await open("floss001");
  await expect(page.getByTestId("project-fabric").getByTestId("copy-code")).toHaveCount(0);
  const code = (n: string) => page.locator("li[data-row]").filter({ hasText: `DMC ${n}` }).getByTestId("copy-code");
  await page.getByTestId("filter-all").click();
  await code("310").click();
  await expect(page.getByTestId("page-toast")).toContainText("DMC 310 copied");
  expect(await clipboard()).toBe("DMC 310");
  await page.getByTestId("filter-buy").click();
  await code("321").click();
  await expect(page.getByTestId("page-toast")).toContainText("DMC 321 copied");
  expect(await clipboard()).toBe("DMC 321");
  await open("floss002");
  await page.getByTestId("project-fabric").getByTestId("copy-code").click();
  expect(await clipboard()).toMatch(/^DMC Aida 14 ct /);
});

test("a row's tint goes past the words at both sides, not cut by the fold it stands in (redesign 4b, B3)", async ({ page, context }) => {
  await account(context, { projects: [floss()] });
  await page.goto("/en/projects/floss001");
  await page.getByTestId("tab-materials").click();
  await page.getByTestId("filter-all").click();
  const row = page.locator("li[data-row]").filter({ hasText: "DMC 310" });
  await row.scrollIntoViewIfNeeded();
  // what is cut can't be pointed at: 2 px inside its left and its right edge it is still the row
  expect(await row.evaluate((el) => {
    const b = el.getBoundingClientRect(), y = b.top + b.height / 2;
    return [b.left + 2, b.right - 2].map((x) => el.contains(document.elementFromPoint(x, y)));
  })).toEqual([true, true]);
});

/** A plain PNG, `n` × `n`: what the account keeps of a design drawn one pixel for a cross. */
function squarePng(n: number) {
  const crc = (b: Buffer) => {
    let c = ~0;
    for (const x of b) {
      c ^= x;
      for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    }
    return ~c >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(n, 0);
  head.writeUInt32BE(n, 4);
  head.set([8, 2], 8);
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", head), chunk("IDAT", deflateSync(Buffer.alloc((n * 3 + 1) * n, 120))), chunk("IEND", Buffer.alloc(0))]);
}

test("a square design's small picture fills its place on the project's page (redesign 4b, B4)", async ({ page, context }) => {
  const { server } = await account(context, { projects: [project("sq000001", { name: "Square", patternId: "square" })] });
  server.savePattern({ ...serializePattern(createPattern(125, 125, "Square")), id: "square", name: "Square" });
  server.previews.add("square");
  await context.route(/\/api\/patterns\/square\/preview/, (r) => r.fulfill({ contentType: "image/png", body: squarePng(125) }));
  await page.goto("/en/projects/sq000001");
  const place = page.getByTestId("project-picture"), picture = place.locator("img");
  await expect(picture).toBeVisible();
  await expect.poll(() => picture.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(125);
  const [frame, box] = [(await place.boundingBox())!, (await picture.boundingBox())!];
  expect(frame.width).toBeGreaterThan(250);
  expect(Math.round(box.width)).toBe(Math.round(frame.width));
  expect(Math.round(box.height)).toBe(Math.round(frame.height));
});
