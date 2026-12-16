import type { NextRequest } from "next/server";
import { currentUserId } from "@/server/auth";
import { previewOf, previewUrl, putPreview } from "@/server/patterns";
import { assets } from "@/server/storage";

const unauthorized = () => Response.json({ error: "Sign in first" }, { status: 401 });
const MAX_PREVIEW = 2_000_000;

/** The pattern's preview picture (PNG), kept in object storage. */
export async function PUT(req: NextRequest, ctx: RouteContext<"/api/patterns/[id]/preview">) {
  const user = await currentUserId();
  if (!user) return unauthorized();
  const png = new Uint8Array(await req.arrayBuffer());
  const isPng = png.length > 8 && png[0] === 0x89 && png[1] === 0x50 && png[2] === 0x4e && png[3] === 0x47;
  if (!isPng || png.length > MAX_PREVIEW) return Response.json({ error: "Not a PNG preview" }, { status: 400 });
  return (await putPreview(user, (await ctx.params).id, png)) ? new Response(null, { status: 204 }) : Response.json({ error: "Not found" }, { status: 404 });
}

/**
 * The picture. `?v=<version>` (the list's previewVersion): the picture itself, cached for good — it never changes under
 * its version (B68 §19 W4). Without it (an app from before), or for another version: a short-lived link to it.
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/patterns/[id]/preview">) {
  const user = await currentUserId();
  if (!user) return unauthorized();
  const id = (await ctx.params).id, v = new URL(req.url).searchParams.get("v");
  if (v) {
    const p = await previewOf(user, id);
    if (p && p.version === v) {
      const file = await assets.download(p.key).catch(() => null);
      if (file) return new Response(file.stream(), { headers: { "content-type": "image/png", "cache-control": IMMUTABLE } });
    }
  }
  const url = await previewUrl(user, id);
  return url ? new Response(null, { status: 302, headers: { location: url, "cache-control": "no-store" } }) : Response.json({ error: "Not found" }, { status: 404 });
}

/** A picture that never changes under its link, the person's own. */
const IMMUTABLE = "private, max-age=31536000, immutable";
