import { currentUserId } from "@/server/auth";
import { listPresets } from "@/server/presets";

/** The signed-in user's own presets for a new pattern (SPEC §15.64). */
export async function GET() {
  const user = await currentUserId();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  return Response.json(await listPresets(user));
}
