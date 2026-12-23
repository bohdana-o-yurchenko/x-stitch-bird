"use client";

import { ReferenceWindow } from "./ReferenceWindow";
import { useReferenceLayer } from "./useReferenceLayer";

export function ReferenceLayer() {
  const refs = useReferenceLayer();
  return (
    <>
      {refs.map((r) => (
        <ReferenceWindow key={r.id} data={r} />
      ))}
    </>
  );
}
