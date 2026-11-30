import { currentUserId } from "@/server/auth";
import { listSpecials } from "@/server/specials";

/** The signed-in user's own special stitches (SPEC §15.62). */
export async function GET() {
  const user = await currentUserId();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  return Response.json(await listSpecials(user));
}
