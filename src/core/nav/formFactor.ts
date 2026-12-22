/*
 * The device class (mobile plan D7, 2.2): decided by media queries, before the first paint — never by user agent.
 *
 * - phone: the shortest side under 600 CSS px — a narrow window of any kind, or a short one on a touch screen (a phone
 *   turned sideways keeps being a phone);
 * - tablet: a touch screen with both sides 600 or more;
 * - laptop: everything else (a short laptop window stays a laptop).
 */
export type FormFactor = "phone" | "tablet" | "laptop";

/**
 * Whether the phone and tablet screens (mobile plan Stage 3) are released. Until they are: a tablet is a laptop (the
 * pages as on a laptop), and a phone shows only "mobile is coming" (ui/mobile/MobileSoon).
 */
// The variable is set only for a test build (`pnpm test:e2e:mobile`); the release changes this to `true`.
export const MOBILE_SCREENS = process.env.NEXT_PUBLIC_MOBILE_SCREENS === "1";

/** The line between phones and tablets (Android's own 600 dp). */
export const PHONE_SIDE = 600;

export const PHONE_QUERY = `(max-width: ${PHONE_SIDE - 1}px), ((max-height: ${PHONE_SIDE - 1}px) and (pointer: coarse))`;
export const TABLET_QUERY = `(pointer: coarse) and (min-width: ${PHONE_SIDE}px) and (min-height: ${PHONE_SIDE}px)`;

/** The class, from whatever answers media queries. */
export function formFactorFrom(matches: (query: string) => boolean): FormFactor {
  if (matches(PHONE_QUERY)) return "phone";
  return MOBILE_SCREENS && matches(TABLET_QUERY) ? "tablet" : "laptop";
}

/**
 * Runs before the first paint (inlined in the page head): `<html data-form="phone|tablet|laptop">`, kept up to date.
 * The server draws one copy for every device; CSS shows the part that fits with `html[data-form=…]`.
 */
export const FORM_BOOT_SCRIPT = `try{var P=matchMedia(${JSON.stringify(PHONE_QUERY)}),T=matchMedia(${JSON.stringify(TABLET_QUERY)}),set=function(){document.documentElement.dataset.form=P.matches?"phone":${MOBILE_SCREENS}&&T.matches?"tablet":"laptop"};set();P.addEventListener("change",set);T.addEventListener("change",set)}catch(e){}`;
