/** A project's colour in a graph and on its square beside it: one of the eight tokens, by its number; grey for the rest. */
export const seriesColour = (i: number | null): string => (i !== null && i >= 0 && i < 8 ? `var(--series-${i + 1})` : "var(--series-other)");
