import type { NextRequest } from "next/server";
import { currentUserId } from "@/server/auth";
import { deletePattern, getPattern, putPattern, validPattern } from "@/server/patterns";

const unauthorized = () => Response.json({ error: "Sign in first" }, { status: 401 });

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/patterns/[id]">) {
  const user = await currentUserId();
  if (!user) return unauthorized();
  const found = await getPattern(user, (await ctx.params).id);
  if (!found) return Response.json({ error: "Not found" }, { status: 404 });
  // the revision in a header: the body stays the pattern file, as older app versions read it. Streamed in pieces —
  // a big pattern (up to 20 MB) is more than a function may answer at once (4.5 MB, B68 §15.8)
  const text = JSON.stringify(found.doc), enc = new TextEncoder(), PIECE = 1 << 20;
  let at = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(c) {
      if (at >= text.length) return c.close();
      c.enqueue(enc.encode(text.slice(at, (at += PIECE))));
    },
  });
  return new Response(body, { headers: { "content-type": "application/json", "x-rev": String(found.rev), "x-updated-at": String(found.updatedAt) } });
}

/**
 * Saves the whole pattern file (the same as a downloaded .xbird). Header `x-base-rev`: the revision the change was
 * made over — 409 `{ rev, doc, updatedAt }` with the account's copy and its time when it has had another save since, `{ rev, deleted }` when
 * it was deleted since. `x-window`: the window.
 */
export async function PUT(req: NextRequest, ctx: RouteContext<"/api/patterns/[id]">) {
  const user = await currentUserId();
  if (!user) return unauthorized();
  const { id } = await ctx.params;
  const doc: unknown = await req.json().catch(() => null);
  if (!validPattern(doc, id)) return Response.json({ error: "Not a pattern file" }, { status: 400 });
  const baseHeader = req.headers.get("x-base-rev"), base = baseHeader === null ? undefined : Number(baseHeader);
  if (base !== undefined && !Number.isInteger(base)) return Response.json({ error: "Bad x-base-rev" }, { status: 400 });
  const r = await putPattern(user, doc, base, req.headers.get("x-window")?.slice(0, 64) || undefined);
  if (r.ok) return Response.json({ updatedAt: r.updatedAt, rev: r.rev });
  // the account is full (SPEC §15.35): the browser keeps it
  if ("limit" in r) return Response.json({ error: "patternLimit", max: r.limit }, { status: 403 });
  // deleted since: no copy to hand back; a save over this revision brings it back
  if ("deleted" in r) return Response.json({ rev: r.deleted.rev, deleted: true }, { status: 409 });
  return Response.json({ rev: r.current.rev, doc: r.current.doc, ...(r.current.updatedAt ? { updatedAt: r.current.updatedAt } : {}) }, { status: 409 });
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/patterns/[id]">) {
  const user = await currentUserId();
  if (!user) return unauthorized();
  await deletePattern(user, (await ctx.params).id);
  return new Response(null, { status: 204 });
}
