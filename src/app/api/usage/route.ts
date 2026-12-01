import { currentUserId } from "@/server/auth";
import { usage } from "@/server/patterns";
import { photoUsage } from "@/server/pictures";
import { limitsOf } from "@/server/access";

/** What the signed-in account holds against its limits (SPEC §15.35). */
export async function GET() {
  const user = await currentUserId();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  const [patterns, photos, limits] = await Promise.all([usage(user), photoUsage(user), limitsOf(user)]);
  return Response.json({ ...patterns, photos, maxPhotos: limits.photos });
}
