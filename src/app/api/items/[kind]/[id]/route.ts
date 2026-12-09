import type { NextRequest } from "next/server";
import { changeItems, cleanChanges, storedItems } from "@/server/items";
import { badId, itemsGate } from "@/server/itemsRoute";
import { pushItem } from "@/server/sync";
import { asSyncError, baseRevOf, MAX_RECORD, syncError, tokenOf } from "@/server/syncRoute";

/*
 * One of the user's own things. With `x-base-rev` (B68 step A, the records engine): stored only over that revision —
 * 409 with the server's copy otherwise — the answer the stored record; errors as codes (§13.3). Without it (an app
 * from before): saved as it comes, 204, as always.
 */

/** Saves one (new or changed), under the path's id. */
export async function PUT(req: NextRequest, ctx: RouteContext<"/api/items/[kind]/[id]">) {
  const { kind, id } = await ctx.params;
  const base = baseRevOf(req);
  const g = await itemsGate(kind, "use");
  if (g instanceof Response) return base === null ? g : asSyncError(g);
  const text = await req.text().catch(() => "");
  if (base !== null && text.length > MAX_RECORD) return syncError("too_large");
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {}
  const changes = cleanChanges(g.kind, { put: [body] }, await storedItems(g.user, g.kind, [id]));
  if (badId(id) || !changes || changes.put[0]!.id !== id) return base === null ? Response.json({ error: "Not one of these" }, { status: 400 }) : syncError("invalid");
  if (base === "bad") return syncError("invalid");
  if (base === null) {
    if (!(await changeItems(g.user, g.kind, changes))) return Response.json({ error: "Too many" }, { status: 409 });
    return new Response(null, { status: 204 });
  }
  const data = changes.put[0]! as Record<string, unknown> & { id: string };
  // worked out on each device, never synced (§7.4): a project's needs aren't stored from a push
  if (g.kind === "project") {
    delete data.needs;
    delete data.needsAt;
  }
  const r = await pushItem(g.user, g.kind, id, data, base, tokenOf(req));
  return r.ok ? Response.json(r.record) : syncError(r.error, r.record ? { record: r.record } : {});
}

/** Removes one — allowed while the user may still read the kind (SPEC §15.68). With a base rev: a tombstone over it. */
export async function DELETE(req: NextRequest, ctx: RouteContext<"/api/items/[kind]/[id]">) {
  const { kind, id } = await ctx.params;
  const base = baseRevOf(req);
  const g = await itemsGate(kind, "read");
  if (g instanceof Response) return base === null ? g : asSyncError(g);
  if (badId(id)) return base === null ? Response.json({ error: "Not an id" }, { status: 400 }) : syncError("invalid");
  if (base === "bad") return syncError("invalid");
  if (base === null) {
    await changeItems(g.user, g.kind, { put: [], remove: [id] });
    return new Response(null, { status: 204 });
  }
  const r = await pushItem(g.user, g.kind, id, null, base, tokenOf(req));
  return r.ok ? Response.json(r.record) : syncError(r.error, r.record ? { record: r.record } : {});
}
