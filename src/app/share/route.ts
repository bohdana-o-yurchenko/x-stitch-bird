import { routing } from "@/i18n/routing";

/*
 * A share (the manifest's share_target) is answered by the installed app's service worker, which keeps the files on the
 * device — they never come here. This is for when no worker is in charge (the app was removed, or a form was sent by
 * hand): the files are not read, and the Received screen says nothing arrived.
 */
export function POST(request: Request) {
  const asked = new URL(request.url).searchParams.get("l") ?? "";
  const locale = (routing.locales as readonly string[]).includes(asked) ? asked : routing.defaultLocale;
  return Response.redirect(new URL(`/${locale}/receive`, request.url), 303);
}
