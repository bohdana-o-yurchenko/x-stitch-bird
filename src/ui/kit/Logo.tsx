import { cx } from "./cx";
import s from "./logo.module.css";
import { LOGO } from "./logoPaths";

/** The app's sign: a soaring stork in the colour of the words, nothing behind it. It says nothing by itself: the app's name stands beside it. */
export function Logo({ size = 96, className }: { size?: number; className?: string }) {
  const cut = size >= LOGO.big.from ? "big" : size >= LOGO.small.from ? "small" : "tiny";
  return (
    <svg className={cx(s.logo, className)} viewBox="0 0 256 256" width={size} height={size} aria-hidden="true" data-logo={cut}>
      {LOGO[cut].paths.map((p) => <path key={p.d} d={p.d} strokeWidth={p.line ?? 0} />)}
    </svg>
  );
}
