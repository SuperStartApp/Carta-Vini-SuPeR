import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfig } from "./lib/supabase-config";
import { serviceCookie } from "./lib/service";
import { legacyEnabled, inLocaleUrl } from "./lib/inlocale-cutover";

export async function proxy(request: NextRequest) {
  if (!legacyEnabled()) {
    // Drop legacy query parameters and never forward old form submissions.
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new NextResponse(null, { status: 410, headers: { "Cache-Control": "no-store" } });
    }
    const moved = NextResponse.redirect(inLocaleUrl, 303);
    moved.headers.set("Cache-Control", "no-store");
    return moved;
  }
  const path = request.nextUrl.pathname;
  const service = path === "/servizio" || path.startsWith("/servizio/");
  if (path === "/servizio/manifest.webmanifest" || path === "/servizio/versione"
    || path.startsWith("/servizio/icons/")) return NextResponse.next();

  const connection = supabaseConfig();
  let response = NextResponse.next({ request });
  if (!connection) {
    if (service) response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  const db = createServerClient(connection.url, connection.key, {
    cookieOptions: { ...(service ? serviceCookie : {}), httpOnly: true, secure: request.nextUrl.protocol === "https:" },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items, headers) => {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        for (const [name, value] of Object.entries(headers ?? {})) response.headers.set(name, value);
      },
    },
  });
  await db.auth.getClaims();
  if (service) response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/admin/:path*", "/login", "/servizio/:path*"] };

