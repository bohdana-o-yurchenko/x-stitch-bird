import type { NextRequest } from "next/server";
import { currentUserId } from "@/server/auth";
import { getHeader } from "@/server/patterns";

/** A pattern's whole header — its colours' uses (B68 §19 W2): a project's needs without reading the document. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/patterns/[id]/header">) {
  const user = await currentUserId();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  const h = await getHeader(user, (await ctx.params).id);
  return h ? Response.json(h, { headers: { "cache-control": "private, no-cache" } }) : Response.json({ error: "Not found" }, { status: 404 });
}
