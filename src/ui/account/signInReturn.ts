/*
 * Where Google leads back to (mobile plan 2.6). In the installed app the sign-in leaves the app's window for Google
 * and must return into it: the address has to be on this site and inside the app's scope (the manifest's `scope: "/"`),
 * or Android opens it in a Chrome tab instead. An address that isn't (another site, a made-up path) is the current page.
 */
export function signInReturn(returnTo: string | undefined, here: string): string {
  try {
    const home = new URL(here);
    const url = new URL(returnTo ?? here, home.origin);
    // another site, or the app's own API (a callback that would land on JSON)
    if (url.origin !== home.origin || url.pathname.startsWith("/api/")) return home.href;
    return url.href;
  } catch {
    return here;
  }
}
