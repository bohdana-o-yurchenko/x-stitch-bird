import { featureLevel, type FeatureId, type Level } from "@/core/access/access";
import { whoIs } from "./access";
import { currentUserId } from "./auth";
import { isAdmin } from "./roles";

/**
 * The gate of a feature's API routes: the signed-in user's id when they may `need` it (`use`, or `read` their own
 * data), else the answer to send — 401 signed out, 403 without access.
 */
export async function gate(f: FeatureId, need: Exclude<Level, "none">): Promise<{ user: string } | Response> {
  const user = await currentUserId();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  const level = featureLevel(f, await whoIs(user));
  if (level === "use" || (need === "read" && level === "read")) return { user };
  return Response.json({ error: "feature", feature: f }, { status: 403 });
}

/** The gate of the admin pages' routes: the admin's id, else 401 / 403. */
export async function adminGate(): Promise<{ user: string } | Response> {
  const user = await currentUserId();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  return (await isAdmin(user)) ? { user } : Response.json({ error: "Admins only" }, { status: 403 });
}
