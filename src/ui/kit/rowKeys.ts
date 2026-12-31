import type { KeyboardEvent } from "react";

/** ↑ ↓ Home End move between the rows of a column that show (`rows`: a selector of theirs): `Tree`, `GroupNav`. */
export const rowKeys = (rows: string) => (e: KeyboardEvent<HTMLElement>) => {
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>(rows)].filter((el) => !el.closest("[inert]") && !el.matches(":disabled") && el.offsetParent !== null);
  const i = all.indexOf(document.activeElement as HTMLElement);
  if (i < 0) return;
  e.preventDefault();
  const next = e.key === "Home" ? all[0] : e.key === "End" ? all[all.length - 1] : all[(i + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length];
  next?.focus();
};
