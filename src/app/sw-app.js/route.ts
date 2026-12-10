import { routing } from "@/i18n/routing";
import { offlinePages, offlineShells, serviceWorkerScript } from "@/ui/install/serviceWorker";
import { buildAssets } from "@/server/offlineAssets";

// the installed app's (B68 §14): made once while building, from the build's own files
export const dynamic = "force-static";

export function GET() {
  const { version, assets } = buildAssets();
  const manifests = routing.locales.map((l) => `/${l}/manifest.webmanifest`);
  const script = serviceWorkerScript({ version, pages: offlinePages(routing.locales), home: `/${routing.defaultLocale}`, assets: [...assets, ...manifests], shells: offlineShells(routing.locales) });
  // checked for a new version on every start: never kept by the browser's own cache
  return new Response(script, { headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" } });
}
