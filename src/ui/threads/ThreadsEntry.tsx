"use client";

import dynamic from "next/dynamic";

const ThreadsApp = dynamic(() => import("./ThreadsApp"), { ssr: false });

/** Your own threads (`/threads`) or beads (`/beads`) — one page, two kinds. */
export function ThreadsEntry({ kind }: { kind: "thread" | "bead" }) {
  return <ThreadsApp kind={kind} />;
}
