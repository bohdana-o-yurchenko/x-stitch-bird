import { formatNumber } from "../kit";

/** The percent with as many decimals as it takes to show it moving (3 %, 0.3 %, 0.07 %). */
export function percent(share: number, locale: string): string {
  const v = share * 100, digits = v === 0 || v >= 10 ? 0 : v >= 1 ? 1 : v >= 0.1 ? 2 : 3;
  return `${formatNumber(v, locale, { maximumFractionDigits: digits, minimumFractionDigits: v && v < 10 ? Math.min(digits, 1) : 0 })} %`;
}
