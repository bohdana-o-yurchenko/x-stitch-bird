import { cx } from "./cx";
import { ICONS, type IconName } from "./icons";
import s from "./icon.module.css";

export type { IconName };
/** sm 16: in small text, a caret · md 18 (20 on touch): in controls, a section's sign · lg 22: navigation, touch. */
export type IconSize = "sm" | "md" | "lg";

/** One of the app's signs (./icons), in the colour of the words beside it. Always beside words, or in a control that has a name: it says nothing by itself. */
export function Icon({ name, size = "md", on, className }: { name: IconName; size?: IconSize; /** Filled: the star of what is in focus. */ on?: boolean; className?: string }) {
  return (
    <svg className={cx(s.icon, size !== "md" && s[size], (name === "dots" || name === "grip") && s.dots, on && s.on, className)} viewBox="0 0 24 24" aria-hidden="true">
      {/* one length for ✓: it can be drawn (`motion.draw`) */}
      <path d={ICONS[name]} pathLength={name === "check" ? 1 : undefined} />
    </svg>
  );
}
