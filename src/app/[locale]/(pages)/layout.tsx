import { PagesShell } from "@/ui/home/PagesShell";

/**
 * The main pages — My patterns, Floss, Beads, Stitches, Check, Stats, Account, Help, Support, Privacy (SPEC §15.26): one bar for all of them,
 * kept while going from one to another; only the page under it changes.
 */
export default function PagesLayout({ children }: { children: React.ReactNode }) {
  return <PagesShell>{children}</PagesShell>;
}
