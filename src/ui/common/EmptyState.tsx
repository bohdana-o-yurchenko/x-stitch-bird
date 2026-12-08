import Image from "next/image";
import type { ReactNode } from "react";
import { Placeholder } from "../kit";

/** The bird (B66 will bring drawings of its own): the picture of every page-size placeholder. */
export const Bird = () => <Image src="/icon.svg" alt="" width={72} height={72} unoptimized />;

/** Nothing here: the bird, what that means, and what can be done — one look for every empty page, list and search. */
export function EmptyState({ title, hint, testId, children }: { title: string; hint?: ReactNode; testId?: string; children?: ReactNode }) {
  return (
    <Placeholder art={<Bird />} title={title} hint={hint} testId={testId}>
      {children}
    </Placeholder>
  );
}
