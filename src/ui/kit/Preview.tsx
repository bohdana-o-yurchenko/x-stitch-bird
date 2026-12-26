import type { CSSProperties, ReactNode } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";
import { Waiting } from "./Spinner";
import s from "./preview.module.css";

/**
 * A picture in its frame: an image (`src`) or a drawing of one's own (`children`: a canvas). Still coming (`loading`): its
 * place, then a small spinner; none: the cloth with a picture's sign. `add`: with no picture its place is the button that
 * adds one ("Add photo…").
 */
export function Preview({ src, alt = "", loading, add, children, ratio, fit = "contain", grow, pixelated, className, style, testId }: {
  src?: string | null;
  alt?: string;
  loading?: boolean;
  add?: { label: string; title?: string; onClick: () => void; testId?: string };
  children?: ReactNode;
  /** width / height, e.g. "4 / 3". */
  ratio?: string;
  fit?: "contain" | "cover";
  /** A small picture grows to the frame (contain): a design's preview in a big cell. */
  grow?: boolean;
  pixelated?: boolean;
  className?: string;
  style?: CSSProperties;
  testId?: string;
}) {
  const none = !children && !src && !loading;
  const look = cx(s.preview, fit === "cover" && s.cover, grow && fit === "contain" && s.grow, pixelated && s.pixelated, none && s.cloth, className);
  const place = { aspectRatio: ratio, ...style };
  if (none && add) return <button type="button" className={look} style={place} title={add.title} onClick={add.onClick} data-testid={add.testId ?? testId}>{add.label}</button>;
  return (
    <div className={look} style={place} data-testid={testId}>
      {/* eslint-disable-next-line @next/next/no-img-element -- blob: and data: URLs of the user's own pictures */}
      {children ?? (src ? <img src={src} alt={alt} loading="lazy" /> : loading ? <Waiting size="sm" height="100%" /> : <Icon name="image" />)}
    </div>
  );
}
