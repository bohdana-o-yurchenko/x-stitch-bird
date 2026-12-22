// Bytes as megabytes: one rounding for what's shown, and one for what's compared with a limit.
const MB = 1024 * 1024;

/** A size or an amount as shown: one decimal under 10, whole above, at least 0.1 for anything at all. */
export const mb = (bytes: number): number => {
  const n = bytes / MB;
  return !bytes ? 0 : n < 10 ? Math.max(0.1, Math.round(n * 10) / 10) : Math.round(n);
};

/** Against a limit ("needs 5 of 3 MB"): whole and rounded up, at least 1. */
export const mbUp = (bytes: number): number => Math.max(1, Math.ceil(bytes / MB));
