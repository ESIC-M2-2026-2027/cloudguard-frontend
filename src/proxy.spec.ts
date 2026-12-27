import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { proxy } from "./proxy";

// Aucun réseau : fetch est remplacé, on vérifie ce que le proxy lui demande et ce qu'il rend.
const appelBackend = vi.fn<typeof fetch>();
const requete = (chemin: string, init?: ConstructorParameters<typeof NextRequest>[1]) =>
  new NextRequest(`http://localhost:3000${chemin}`, init);
const urlAppelee = () => String(appelBackend.mock.calls[0][0]);
const entetesEnvoyes = () => new Headers(appelBackend.mock.calls[0][1]?.headers);

beforeEach(() => {
  vi.stubGlobal("fetch", appelBackend);
  vi.stubEnv("API_PROXY_TARGET", "http://backend-a:4000");
  appelBackend.mockReset();
  appelBackend.mockImplementation(async () => Response.json({ status: "ok" }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("proxy /api", () => {
  it("lit API_PROXY_TARGET à chaque requête, pas au chargement du module", async () => {
    await proxy(requete("/api/incidents?statut=OPEN"));
    expect(urlAppelee()).toBe("http://backend-a:4000/api/incidents?statut=OPEN");

    appelBackend.mockClear();
    vi.stubEnv("API_PROXY_TARGET", "http://backend-b:4500");
    await proxy(requete("/api/health"));
    expect(urlAppelee()).toBe("http://backend-b:4500/api/health");
  });

  it.each(["/api//pirate.example/x", "/api/@pirate.example/", "/api/http://pirate.example/"])(
    "n'appelle jamais un autre hôte que la cible : %s",
    async (chemin) => {
      await proxy(requete(chemin, { headers: { host: "pirate.example" } }));
      expect(new URL(urlAppelee()).host).toBe("backend-a:4000");
      expect(entetesEnvoyes().has("host")).toBe(false);
    },
  );

  it("répond 404 hors de /api/, sans appeler le backend", async () => {
    const reponse = await proxy(requete("/api/%2e%2e/secret"));
    expect(reponse.status).toBe(404);
    expect(appelBackend).not.toHaveBeenCalled();
  });

  it("transmet le cookie, le corps et X-Forwarded-For", async () => {
    await proxy(
      requete("/api/incidents", {
        method: "POST",
        body: '{"titre":"Panne"}',
        headers: { cookie: "cloudguard_session=jeton", "x-forwarded-for": "203.0.113.7" },
      }),
    );
    const init = appelBackend.mock.calls[0][1];
    expect(init?.method).toBe("POST");
    expect(new TextDecoder().decode(init?.body as ArrayBuffer)).toBe('{"titre":"Panne"}');
    expect(entetesEnvoyes().get("cookie")).toBe("cloudguard_session=jeton");
    expect(entetesEnvoyes().get("x-forwarded-for")).toBe("203.0.113.7");
  });

  it("rend le statut et tous les Set-Cookie du backend", async () => {
    const headers = new Headers({ "content-encoding": "gzip" });
    headers.append("set-cookie", "a=1; HttpOnly");
    headers.append("set-cookie", "b=2; SameSite=Lax");
    appelBackend.mockResolvedValue(new Response("{}", { status: 401, headers }));

    const reponse = await proxy(requete("/api/auth/me"));
    expect(reponse.status).toBe(401);
    expect(reponse.headers.getSetCookie()).toEqual(["a=1; HttpOnly", "b=2; SameSite=Lax"]);
    expect(reponse.headers.has("content-encoding")).toBe(false);
  });

  it("répond 502 si le backend est injoignable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    appelBackend.mockRejectedValue(new TypeError("fetch failed"));

    const reponse = await proxy(requete("/api/health"));
    expect(reponse.status).toBe(502);
    expect(await reponse.json()).toEqual({ message: "API injoignable" });
  });
});
