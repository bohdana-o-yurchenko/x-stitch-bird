import { currentUserId } from "@/server/auth";
import { usage } from "@/server/patterns";
import { spaceParts } from "@/server/pictures";
import { limitsOf, whoIs } from "@/server/access";

/** What the signed-in account holds against its limits (SPEC §15.35), its space split (BACKLOG B62), and its plan. */
export async function GET() {
  const user = await currentUserId();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  const [patterns, parts, limits, who] = await Promise.all([usage(user), spaceParts(user), limitsOf(user), whoIs(user)]);
  return Response.json({ ...patterns, photos: parts.references + parts.projects, references: parts.references, projectFiles: parts.projects, maxPhotos: limits.photos, plan: who.plan });
}
