import { tinyServiceWorkerScript } from "@/ui/install/serviceWorker";

// for any visit (B68 §14): nothing saved, one page offline
export const dynamic = "force-static";

export function GET() {
  return new Response(tinyServiceWorkerScript(), { headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" } });
}
