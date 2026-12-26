import { cx } from "./cx";
import s from "./logo.module.css";

type Colour = "white" | "black" | "red";
interface Path {
  d: string;
  fill?: Colour;
  line?: Colour;
  width?: number;
}

/** Three cuts of one stork, by its size: from 40 · 20 to 39 (the bar) · under 20 (a browser's tab). On light and on dark it is drawn apart. */
const CUTS: Record<"big" | "small" | "tiny", Record<"day" | "night", readonly Path[]>> = {
  big: {
    day: [
      { d: "M-87 -5.5H-124M-87 5.5H-114", line: "red", width: 7 },
      { d: "M25 -26C27 -62 12 -99 -24 -126L-26 -105L-42 -114L-40 -92L-57 -95C-56 -66 -44 -45 -27 -26ZM25 26C25 58 12 88 -16 111L-20 93L-35 100L-35 81L-50 82C-49 61 -41 42 -27 26Z", fill: "black" },
      { d: "M25 -26C26.4 -50.5 19.9 -75.4 4.2 -97.4C-4.8 -81.4 -14 -54 -11 -26ZM25 26C25 47.8 19 68.6 6.3 86.9C-2.7 72.9 -13 50 -11 26Z", fill: "white" },
      { d: "M25 -26C27 -62 12 -99 -24 -126L-10 -108C10 -88 19 -58 25 -26ZM25 26C25 58 12 88 -16 111L-4 94C10 78 18 52 25 26Z", fill: "black" },
      { d: "M62 -7.5C38 -9 18 -17 -10 -17C-36 -17 -58 -9 -80 -5L-80 5C-58 9 -36 17 -10 17C18 17 38 9 62 7.5Z", fill: "white" },
      { d: "M64 8C40 9 18 17 -10 17C-36 17 -58 9 -84 5C-58 15 -36 23 -10 23C20 23 42 14 64 8Z", fill: "black" },
      { d: "M68 -8.5L128 0L68 8.5Z", fill: "red" },
    ],
    night: [
      { d: "M-87 -5.5H-124M-87 5.5H-114", line: "red", width: 7 },
      { d: "M25 -26C27 -62 12 -99 -24 -126L-26 -105L-42 -114L-40 -92L-57 -95C-56 -66 -44 -45 -27 -26ZM25 26C25 58 12 88 -16 111L-20 93L-35 100L-35 81L-50 82C-49 61 -41 42 -27 26Z", fill: "black", line: "white", width: 5 },
      { d: "M25 -26C26.4 -50.5 19.9 -75.4 4.2 -97.4C-4.8 -81.4 -14 -54 -11 -26ZM25 26C25 47.8 19 68.6 6.3 86.9C-2.7 72.9 -13 50 -11 26Z", fill: "white" },
      { d: "M62 -7.5C38 -9 18 -17 -10 -17C-36 -17 -58 -9 -80 -5L-80 5C-58 9 -36 17 -10 17C18 17 38 9 62 7.5Z", fill: "white" },
      { d: "M68 -8.5L128 0L68 8.5Z", fill: "red" },
    ],
  },
  small: {
    day: [
      { d: "M-90 0H-118", line: "red", width: 17 },
      { d: "M25 -26C27 -62 12 -99 -24 -126L-26 -105L-42 -114L-40 -92L-57 -95C-56 -66 -44 -45 -27 -26ZM25 26C25 58 12 88 -16 111L-20 93L-35 100L-35 81L-50 82C-49 61 -41 42 -27 26Z", fill: "black" },
      { d: "M25 -26C26.4 -50.5 19.9 -75.4 4.2 -97.4C-4.8 -81.4 -14 -54 -11 -26ZM25 26C25 47.8 19 68.6 6.3 86.9C-2.7 72.9 -13 50 -11 26Z", fill: "white" },
      { d: "M25 -26C27 -62 12 -99 -24 -126L-10 -108C7.2 -88 16.9 -58 25 -26ZM25 26C25 58 12 88 -16 111L-4 94C7.2 78 15.9 52 25 26Z", fill: "black" },
      { d: "M62 -7.5C38 -9 18 -17 -10 -17C-36 -17 -58 -9 -80 -5L-80 5C-58 9 -36 17 -10 17C18 17 38 9 62 7.5Z", fill: "white" },
      { d: "M64 8C40 9 18 17 -10 17C-36 17 -58 9 -84 5C-58 19.2 -36 27.2 -10 27.2C20 27.2 42 17.5 64 8Z", fill: "black" },
      { d: "M66 -14L132 0L66 14Z", fill: "red" },
    ],
    night: [
      { d: "M-90 0H-118", line: "red", width: 17 },
      { d: "M25 -26C27 -62 12 -99 -24 -126L-26 -105L-42 -114L-40 -92L-57 -95C-56 -66 -44 -45 -27 -26ZM25 26C25 58 12 88 -16 111L-20 93L-35 100L-35 81L-50 82C-49 61 -41 42 -27 26Z", fill: "black", line: "white", width: 8 },
      { d: "M25 -26C26.4 -50.5 19.9 -75.4 4.2 -97.4C-4.8 -81.4 -14 -54 -11 -26ZM25 26C25 47.8 19 68.6 6.3 86.9C-2.7 72.9 -13 50 -11 26Z", fill: "white" },
      { d: "M62 -7.5C38 -9 18 -17 -10 -17C-36 -17 -58 -9 -80 -5L-80 5C-58 9 -36 17 -10 17C18 17 38 9 62 7.5Z", fill: "white" },
      { d: "M66 -14L132 0L66 14Z", fill: "red" },
    ],
  },
  tiny: {
    day: [
      { d: "M-92 0H-116", line: "red", width: 22 },
      { d: "M34 -30C36 -66 16 -104 -28 -128C-38 -112 -58 -104 -64 -96C-62 -68 -52 -46 -34 -30ZM34 30C34 62 16 92 -20 114C-30 100 -48 94 -56 84C-54 64 -48 46 -34 30Z", fill: "black" },
      { d: "M62 -10C40 -12 20 -21 -12 -21C-38 -21 -58 -13 -80 -8L-80 8C-58 13 -38 21 -12 21C20 21 40 12 62 10Z", fill: "white", line: "black", width: 11 },
      { d: "M64 -19L132 0L64 19Z", fill: "red" },
    ],
    night: [
      { d: "M-92 0H-116", line: "red", width: 22 },
      { d: "M34 -30C36 -66 16 -104 -28 -128C-38 -112 -58 -104 -64 -96C-62 -68 -52 -46 -34 -30ZM34 30C34 62 16 92 -20 114C-30 100 -48 94 -56 84C-54 64 -48 46 -34 30Z", fill: "black", line: "white", width: 11 },
      { d: "M62 -10C40 -12 20 -21 -12 -21C-38 -21 -58 -13 -80 -8L-80 8C-58 13 -38 21 -12 21C20 21 40 12 62 10Z", fill: "white" },
      { d: "M64 -19L132 0L64 19Z", fill: "red" },
    ],
  },
};
const colour = (c?: Colour) => c && `var(--stork-${c})`;

/** The app's sign: a stork in flight, white and black, its beak and legs red. It says nothing by itself: the app's name stands beside it. */
export function Logo({ size = 96, className }: { size?: number; className?: string }) {
  const cut = CUTS[size >= 40 ? "big" : size >= 20 ? "small" : "tiny"];
  return (
    <svg className={cx(s.logo, className)} viewBox="-7 15 241 241" width={size} height={size} fill="none" aria-hidden="true">
      {(["day", "night"] as const).map((time) => (
        <g key={time} className={s[time]} transform="translate(127 131) rotate(-45) scale(1.13)" strokeLinecap="round" strokeLinejoin="round">
          {cut[time].map((p) => <path key={p.d} d={p.d} fill={colour(p.fill)} stroke={colour(p.line)} strokeWidth={p.width} />)}
        </g>
      ))}
    </svg>
  );
}
