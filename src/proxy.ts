import { type NextRequest, NextResponse } from "next/server";

// En-têtes propres à une connexion : fetch les recalcule pour l'appel au backend.
const NON_TRANSMIS_REQUETE = [
  "connection",
  "content-length",
  "expect",
  "host",
  "keep-alive",
  "transfer-encoding",
  "upgrade",
];
// fetch a déjà décompressé la réponse : sa taille et son encodage d'origine sont faux.
const NON_TRANSMIS_REPONSE = [
  "connection",
  "content-encoding",
  "content-length",
  "keep-alive",
  "transfer-encoding",
];

/**
 * Relaie /api/* vers le backend. Le navigateur ne parle qu'au frontend : même origine, donc
 * le cookie de session fonctionne et CORS n'intervient pas.
 *
 * - API_PROXY_TARGET est lue à l'exécution. Les `rewrites` de next.config.ts ne conviennent
 *   pas : en mode standalone, ils sont figés au moment du build.
 * - L'hôte appelé vient UNIQUEMENT de API_PROXY_TARGET, jamais de la requête (pas de proxy
 *   ouvert) : seuls le chemin, limité à /api/, et les paramètres sont repris.
 * - `fetch` plutôt que NextResponse.rewrite, qui répond 500 (et non 502) si le backend est
 *   injoignable.
 */
export async function proxy(request: NextRequest) {
  try {
    const url = new URL(process.env.API_PROXY_TARGET || "http://localhost:4000");
    url.pathname = request.nextUrl.pathname;
    url.search = request.nextUrl.search;
    // Contrôlé après normalisation de l'URL (« .. », encodages).
    if (!url.pathname.startsWith("/api/")) {
      return NextResponse.json({ message: "Route inconnue" }, { status: 404 });
    }

    const entetes = new Headers(request.headers);
    NON_TRANSMIS_REQUETE.forEach((nom) => entetes.delete(nom));
    const avecCorps = request.method !== "GET" && request.method !== "HEAD";

    const reponse = await fetch(url, {
      method: request.method,
      headers: entetes,
      body: avecCorps ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "manual", // une redirection est rendue au navigateur, jamais suivie ici
    });

    const entetesReponse = new Headers(reponse.headers);
    NON_TRANSMIS_REPONSE.forEach((nom) => entetesReponse.delete(nom));
    return new NextResponse(reponse.body, {
      status: reponse.status,
      headers: entetesReponse,
    });
  } catch (error) {
    console.error("Proxy /api : backend injoignable", error);
    return NextResponse.json({ message: "API injoignable" }, { status: 502 });
  }
}

export const config = { matcher: "/api/:path*" };
