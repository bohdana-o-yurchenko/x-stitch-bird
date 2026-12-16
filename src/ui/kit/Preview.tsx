import type { CSSProperties, ReactNode } from "react";
import { cx } from "./cx";
import { Skeleton } from "./Spinner";
import s from "./preview.module.css";

/**
 * The one preview frame (B64): an image (`src`) or a drawing of one's own (`children`: a canvas) in a tinted box,
 * a grey pulsing place while `src` is still coming (`loading`), `fallback` when there's none.
 */
export function Preview({ src, alt = "", loading, fallback, children, ratio, fit = "contain", grow, pixelated, className, style, testId }: {
  src?: string | null;
  alt?: string;
  loading?: boolean;
  fallback?: ReactNode;
  children?: ReactNode;
  /** width / height, e.g. "4 / 3". */
  ratio?: string;
  fit?: "contain" | "cover";
  /** A small picture grows to the frame (contain): a pattern's preview in a big cell. */
  grow?: boolean;
  pixelated?: boolean;
  className?: string;
  style?: CSSProperties;
  testId?: string;
}) {
  return (
    <div className={cx(s.preview, fit === "cover" && s.cover, grow && fit === "contain" && s.grow, pixelated && s.pixelated, className)} style={{ aspectRatio: ratio, ...style }} data-testid={testId}>
      {/* eslint-disable-next-line @next/next/no-img-element -- blob: and data: URLs of the user's own pictures */}
      {children ?? (src ? <img src={src} alt={alt} loading="lazy" /> : loading ? <Skeleton className={s.wait} /> : fallback)}
    </div>
  );
}
