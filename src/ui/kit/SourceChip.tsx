import { cx } from "./cx";
import { Icon } from "./Icon";
import { Menu, type MenuItem } from "./Menu";
import s from "./source.module.css";

/** Where something comes from ("From the kit"), said on the button that changes it. No `items`: only the words. `title`: what it asks, a phone's sheet has it as its title. */
export function SourceChip({ label, items, title, size = "sm", testId }: { label: string; items?: MenuItem[]; title?: string; /** lg 48: touch. */ size?: "sm" | "lg"; testId?: string }) {
  if (!items) return <span title={title} data-testid={testId}>{label}</span>;
  return <Menu className={cx(s.chip, size === "lg" && s.lg)} title={title} of={title} items={items} disabled={!items.length} testId={testId} label={<>{label}<Icon name="down" size="sm" /></>} />;
}
