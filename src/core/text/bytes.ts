// Bytes as megabytes, each rounding the app shows or compares with.
const MB = 1024 * 1024;

/** One decimal, at least 0.1 for anything at all. */
export const mbOneDecimal = (bytes: number): number => (bytes ? Math.max(0.1, Math.round(bytes / (MB / 10)) / 10) : 0);
/** Whole and rounded up, at least 1: what's needed. */
export const mbUp = (bytes: number): number => Math.max(1, Math.ceil(bytes / MB));
/** Whole and rounded up. */
export const mbCeil = (bytes: number): number => Math.ceil(bytes / MB);
/** The nearest whole number: a limit. */
export const mbRound = (bytes: number): number => Math.round(bytes / MB);
