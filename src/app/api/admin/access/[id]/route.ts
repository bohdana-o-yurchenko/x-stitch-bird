import type { NextRequest } from "next/server";
import { cleanAccessChange, setAccess } from "@/server/adminAccess";
import { adminGate } from "@/server/gate";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Sets one account's plan and grants (SPEC §15.68) — admins only. */
export async function PUT(req: NextRequest, ctx: RouteContext<"/api/admin/access/[id]">) {
  const g = await adminGate();
  if (g instanceof Response) return g;
  const { id } = await ctx.params;
  const change = cleanAccessChange(await req.json().catch(() => null));
  if (!UUID.test(id) || !change) return Response.json({ error: "Not a change of access" }, { status: 400 });
  return (await setAccess(id, change)) ? new Response(null, { status: 204 }) : Response.json({ error: "No such account" }, { status: 404 });
}
