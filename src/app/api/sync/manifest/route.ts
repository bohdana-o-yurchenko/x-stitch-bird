import { currentUserId } from "@/server/auth";
import { manifest } from "@/server/sync";
import { syncError } from "@/server/syncRoute";

/** What a first pull will bring, by phase (B68 §15.3): counts and bytes, the patterns in use. */
export async function GET() {
  const user = await currentUserId();
  if (!user) return syncError("session");
  return Response.json(await manifest(user));
}
