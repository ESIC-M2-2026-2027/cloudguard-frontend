import { type NextRequest, NextResponse } from "next/server";

/**
 * Redirige /api/* vers le backend. Le navigateur ne parle qu'au frontend : même origine, donc
 * le cookie de session fonctionne et CORS n'intervient pas.
 *
 * API_PROXY_TARGET est lue ici, à l'exécution. Ne pas déplacer cette règle dans les `rewrites`
 * de next.config.ts : en mode standalone, ils sont figés au moment du build.
 */
export function proxy(request: NextRequest) {
  const cible = process.env.API_PROXY_TARGET || "http://localhost:4000";
  const { pathname, search } = request.nextUrl;
  return NextResponse.rewrite(new URL(pathname + search, cible));
}

export const config = { matcher: "/api/:path*" };
