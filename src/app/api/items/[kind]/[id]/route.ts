import type { NextRequest } from "next/server";
import { cleanChanges, storedItems } from "@/server/items";
import { badId, itemsGate } from "@/server/itemsRoute";
import { pushItem } from "@/server/sync";
import { asSyncError, baseRevOf, MAX_RECORD, syncError, tokenOf } from "@/server/syncRoute";

/*
 * One of the user's own things, on the records engine (B68 step A): written only over the revision it was based on
 * (`x-base-rev`) — 409 with the server's copy otherwise — the answer the stored record; errors as codes (§13.3).
 * Reading is the pull's (`/api/sync/pull`).
 */

/** Saves one (new or changed), under the path's id. */
export async function PUT(req: NextRequest, ctx: RouteContext<"/api/items/[kind]/[id]">) {
  const { kind, id } = await ctx.params;
  const g = await itemsGate(kind, "use");
  if (g instanceof Response) return asSyncError(g);
  const base = baseRevOf(req);
  const text = await req.text().catch(() => "");
  if (text.length > MAX_RECORD) return syncError("too_large");
  if (base === null || badId(id)) return syncError("invalid");
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {}
  const changes = cleanChanges(g.kind, { put: [body] }, await storedItems(g.user, g.kind, [id]));
  if (!changes || changes.put[0]!.id !== id) return syncError("invalid");
  const data = changes.put[0]! as Record<string, unknown> & { id: string };
  // worked out on each device, never synced (§7.4): a project's needs aren't stored from a push
  if (g.kind === "project") {
    delete data.needs;
    delete data.needsAt;
  }
  const r = await pushItem(g.user, g.kind, id, data, base, tokenOf(req));
  return r.ok ? Response.json(r.record) : syncError(r.error, r.record ? { record: r.record } : {});
}

/** Removes one — allowed while the user may still read the kind (SPEC §15.68): a tombstone over its base rev. */
export async function DELETE(req: NextRequest, ctx: RouteContext<"/api/items/[kind]/[id]">) {
  const { kind, id } = await ctx.params;
  const g = await itemsGate(kind, "read");
  if (g instanceof Response) return asSyncError(g);
  const base = baseRevOf(req);
  if (base === null || badId(id)) return syncError("invalid");
  const r = await pushItem(g.user, g.kind, id, null, base, tokenOf(req));
  return r.ok ? Response.json(r.record) : syncError(r.error, r.record ? { record: r.record } : {});
}
