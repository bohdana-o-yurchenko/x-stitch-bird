import { adminGate } from "@/server/gate";
import { backfillHeaders } from "@/server/patterns";

/**
 * B68 step A, once after the deploy: fills in the figures and headers of patterns saved before they were kept, a batch
 * a call — called again until `left` is 0. Admins only.
 */
export async function POST() {
  const g = await adminGate();
  if (g instanceof Response) return g;
  return Response.json(await backfillHeaders());
}
