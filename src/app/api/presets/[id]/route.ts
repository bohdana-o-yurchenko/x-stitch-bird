import type { NextRequest } from "next/server";
import { currentUserId } from "@/server/auth";
import { deletePreset, putPreset, validPreset } from "@/server/presets";

const unauthorized = () => Response.json({ error: "Sign in first" }, { status: 401 });

/** Saves one of the user's own presets (new or changed). */
export async function PUT(req: NextRequest, ctx: RouteContext<"/api/presets/[id]">) {
  const user = await currentUserId();
  if (!user) return unauthorized();
  const { id } = await ctx.params;
  const p = validPreset(await req.json().catch(() => null), id);
  if (!p) return Response.json({ error: "Not a preset" }, { status: 400 });
  if (!(await putPreset(user, p))) return Response.json({ error: "Too many presets" }, { status: 409 });
  return new Response(null, { status: 204 });
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/presets/[id]">) {
  const user = await currentUserId();
  if (!user) return unauthorized();
  await deletePreset(user, (await ctx.params).id);
  return new Response(null, { status: 204 });
}
