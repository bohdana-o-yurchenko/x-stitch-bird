import type { NextRequest } from "next/server";
import { currentUserId } from "@/server/auth";
import { pull, purgeTombstones, seenDevice } from "@/server/sync";
import { deviceOf, pullQuery, syncError } from "@/server/syncRoute";

/**
 * Everything of the user's changed since `since` (B68 §7.7): records and pattern headers, tombstones too, in seq order,
 * a page at a time (`limit`, at most 1000). The device names itself (`x-client-id`, `x-device-label`, `x-pending`).
 */
export async function GET(req: NextRequest) {
  const user = await currentUserId();
  if (!user) return syncError("session");
  const q = pullQuery(req.url);
  if (!q) return syncError("invalid");
  const device = deviceOf(req);
  if (device) await seenDevice(user, device.clientId, device.label, device.pending);
  // now and then: tombstones past the horizon
  if (Math.random() < 0.05) await purgeTombstones(user).catch(() => {});
  return Response.json(await pull(user, q.since, q.limit));
}
