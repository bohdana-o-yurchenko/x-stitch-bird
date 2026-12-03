import Image from "next/image";
import type { ReactNode } from "react";
import home from "../home/home.module.css";
import { ui } from "./widgets";

/** Nothing here: the bird, what that means, and what can be done — one look for every empty page, list and search. */
export function EmptyState({ title, hint, testId, children }: { title: string; hint?: ReactNode; testId?: string; children?: ReactNode }) {
  return (
    <section className={home.empty} data-testid={testId}>
      <Image src="/icon.svg" alt="" width={72} height={72} unoptimized />
      <h1>{title}</h1>
      {hint && <p className={ui.hint}>{hint}</p>}
      {children}
    </section>
  );
}
