import { accessOf } from "@/server/access";
import { currentUserId } from "@/server/auth";

/** The signed-in user's plan and every feature's level (SPEC §15.68) — the browser only hides what isn't theirs. */
export async function GET() {
  const user = await currentUserId();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  return Response.json(await accessOf(user));
}
