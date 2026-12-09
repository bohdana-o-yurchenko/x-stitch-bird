import type { NextRequest } from "next/server";
import { changeItems, cleanChanges, storedItems } from "@/server/items";
import { badId, itemsGate } from "@/server/itemsRoute";

/** Saves one of the user's own things (new or changed), under the path's id. 409 when the account holds too many. */
export async function PUT(req: NextRequest, ctx: RouteContext<"/api/items/[kind]/[id]">) {
  const { kind, id } = await ctx.params;
  const g = await itemsGate(kind, "use");
  if (g instanceof Response) return g;
  const body: unknown = await req.json().catch(() => null);
  const changes = cleanChanges(g.kind, { put: [body] }, await storedItems(g.user, g.kind, [id]));
  if (badId(id) || !changes || changes.put[0]!.id !== id) return Response.json({ error: "Not one of these" }, { status: 400 });
  if (!(await changeItems(g.user, g.kind, changes))) return Response.json({ error: "Too many" }, { status: 409 });
  return new Response(null, { status: 204 });
}

/** Removes one — allowed while the user may still read the kind (SPEC §15.68). */
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/items/[kind]/[id]">) {
  const { kind, id } = await ctx.params;
  const g = await itemsGate(kind, "read");
  if (g instanceof Response) return g;
  if (badId(id)) return Response.json({ error: "Not an id" }, { status: 400 });
  await changeItems(g.user, g.kind, { put: [], remove: [id] });
  return new Response(null, { status: 204 });
}
