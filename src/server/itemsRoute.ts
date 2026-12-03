import { isItemId, isItemKind, itemKind, type ItemKindId } from "@/core/items/items";
import { currentUserId } from "./auth";
import { gate } from "./gate";

/**
 * The gate of `/api/items/[kind]`: the signed-in user and the kind, when the kind exists and its role allows `need`
 * (the stitching role without Pro only reads and removes — SPEC §15.68, §15.79); else the answer to send.
 */
export async function itemsGate(kindParam: string, need: "use" | "read"): Promise<{ user: string; kind: ItemKindId } | Response> {
  if (!isItemKind(kindParam)) {
    // signed out, every route says so first
    if (!(await currentUserId())) return Response.json({ error: "Sign in first" }, { status: 401 });
    return Response.json({ error: "No such list" }, { status: 404 });
  }
  const role = itemKind(kindParam).role;
  if (role) {
    const g = await gate(role, need);
    return g instanceof Response ? g : { user: g.user, kind: kindParam };
  }
  const user = await currentUserId();
  return user ? { user, kind: kindParam } : Response.json({ error: "Sign in first" }, { status: 401 });
}

export const badId = (id: string) => (isItemId(id) ? null : Response.json({ error: "Not an id" }, { status: 400 }));

/** `?parent=<id>`: only what belongs to that one (a project's progress); anything not an id is ignored. */
export function parentParam(url: string): string | undefined {
  const parent = new URL(url).searchParams.get("parent");
  return parent && isItemId(parent) ? parent : undefined;
}
