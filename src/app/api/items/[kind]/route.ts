import type { NextRequest } from "next/server";
import { changeItems, cleanChanges, listItems, putIds, storedItems } from "@/server/items";
import { itemsGate, parentParam } from "@/server/itemsRoute";

/** The signed-in user's own things of one kind (SPEC §15.69–15.71): their fabrics, stash, projects. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/items/[kind]">) {
  const g = await itemsGate((await ctx.params).kind, "read");
  if (g instanceof Response) return g;
  return Response.json(await listItems(g.user, g.kind, parentParam(req.url)));
}

/**
 * Many changes in one go, all or none: `{ put: [...], remove: [ids] }`. Removing needs only `read` (one's data is
 * never stuck); saving needs `use`. 409 when the account would hold too many.
 */
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/items/[kind]">) {
  const body: unknown = await req.json().catch(() => null);
  const removing = !!body && typeof body === "object" && !((body as { put?: unknown[] }).put ?? []).length;
  const g = await itemsGate((await ctx.params).kind, removing ? "read" : "use");
  if (g instanceof Response) return g;
  const changes = cleanChanges(g.kind, body, await storedItems(g.user, g.kind, putIds(body)));
  if (!changes) return Response.json({ error: "Not a list of changes" }, { status: 400 });
  if (!(await changeItems(g.user, g.kind, changes))) return Response.json({ error: "Too many" }, { status: 409 });
  return new Response(null, { status: 204 });
}
