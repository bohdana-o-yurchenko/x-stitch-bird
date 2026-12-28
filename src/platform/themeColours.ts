/** Interface colours the chart canvas borrows from the CSS theme tokens (src/app/globals.css). */
export interface ChromeColours {
  stage: string;
  rulerBackground: string;
  rulerText: string;
  rulerLine: string;
  accent: string;
}

export function chromeColours(): ChromeColours | null {
  if (typeof document === "undefined") return null;
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  if (!v("--stage")) return null;
  return { stage: v("--stage"), rulerBackground: v("--bg"), rulerText: v("--muted"), rulerLine: v("--line"), accent: v("--accent") };
}

/** `--dur-chart` in ms: how long the chart's view glides (1 under reduced motion). "140ms", or ".14s" once minified. */
export function chartDuration(): number {
  const time = getComputedStyle(document.documentElement).getPropertyValue("--dur-chart").trim();
  return parseFloat(time) * (time.endsWith("ms") ? 1 : 1000) || 140;
}
