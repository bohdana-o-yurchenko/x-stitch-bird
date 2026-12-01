import type { NextRequest } from "next/server";
import { listAccess } from "@/server/adminAccess";
import { adminGate } from "@/server/gate";

/** Accounts whose email contains `?q=`, with their plan and grants (SPEC §15.68) — admins only. */
export async function GET(req: NextRequest) {
  const g = await adminGate();
  if (g instanceof Response) return g;
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 100);
  return Response.json(await listAccess(q));
}
