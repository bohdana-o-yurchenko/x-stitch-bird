import type { NextRequest } from "next/server";
import { currentUserId } from "@/server/auth";
import { getPatterns } from "@/server/patterns";
import { syncError } from "@/server/syncRoute";

/**
 * Several of the user's pattern files at once (B68 §15.8): `{ ids }` (at most 100) → `{ docs, later, single, missing }`,
 * the answer at most ~2 MB — what didn't fit is asked again (`later`) or alone (`single`).
 */
export async function POST(req: NextRequest) {
  const user = await currentUserId();
  if (!user) return syncError("session");
  const body = (await req.json().catch(() => null)) as { ids?: unknown } | null;
  const ids = body?.ids;
  if (!Array.isArray(ids) || ids.length > 100 || !ids.every((i) => typeof i === "string" && i.length <= 160)) return syncError("invalid");
  return Response.json(await getPatterns(user, ids as string[]));
}
