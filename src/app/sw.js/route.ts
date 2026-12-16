import { routing } from "@/i18n/routing";
import { helpPagesIn, tinyServiceWorkerScript } from "@/ui/install/serviceWorker";
import { buildAssets, helpPictures } from "@/server/offlineAssets";

// for any visit (B68 §14): the help saved for offline; any other page offline, one page saying to install the app
export const dynamic = "force-static";

export function GET() {
  const { version } = buildAssets();
  const pages = Object.fromEntries(routing.locales.map((l) => [l, helpPagesIn(l)]));
  const script = tinyServiceWorkerScript({ version, pages, pictures: helpPictures(routing.locales) });
  return new Response(script, { headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" } });
}
