import type { NextRequest } from "next/server";
import { currentUserId } from "@/server/auth";
import { deleteSpecial, putSpecial, validSpecial } from "@/server/specials";

const unauthorized = () => Response.json({ error: "Sign in first" }, { status: 401 });

/** Saves one of the user's own special stitches (new or changed). */
export async function PUT(req: NextRequest, ctx: RouteContext<"/api/specials/[id]">) {
  const user = await currentUserId();
  if (!user) return unauthorized();
  const { id } = await ctx.params;
  const d: unknown = await req.json().catch(() => null);
  if (!validSpecial(d, id)) return Response.json({ error: "Not a special stitch" }, { status: 400 });
  if (!(await putSpecial(user, d))) return Response.json({ error: "Too many special stitches" }, { status: 409 });
  return new Response(null, { status: 204 });
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/specials/[id]">) {
  const user = await currentUserId();
  if (!user) return unauthorized();
  await deleteSpecial(user, (await ctx.params).id);
  return new Response(null, { status: 204 });
}
