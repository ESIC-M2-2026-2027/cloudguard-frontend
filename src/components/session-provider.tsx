"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { ApiError, fetchMe, type Profil } from "@/lib/api";

type Session = {
  /** null tant que GET /auth/me n'a pas répondu. */
  profil: Profil | null;
  /** À appeler sur une erreur d'API : renvoie vers /login si la session a expiré (401). */
  handleApiError: (error: unknown) => void;
};

const SessionContext = createContext<Session | null>(null);

/** Utilisateur connecté et gestion des 401, pour les pages sous le SessionProvider. */
export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession hors du SessionProvider");
  return session;
}

/**
 * Vérifie la session (GET /auth/me) des pages protégées ; sans session valide, redirige
 * vers /login. Les pages sont toujours rendues (Next valide ainsi la navigation instantanée,
 * cf. Cache Components) : leurs données viennent de l'API, qui répond 401 sans session, et
 * `handleApiError` renvoie alors vers /login. Rien n'est donc affiché à un visiteur.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [profil, setProfil] = useState<Profil | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchMe(controller.signal)
      .then((me) => {
        if (me) setProfil(me);
        else router.replace("/login");
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setError(e instanceof Error ? e.message : String(e));
      });
    return () => controller.abort();
  }, [router]);

  const handleApiError = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) router.replace("/login");
    },
    [router],
  );

  return (
    <SessionContext.Provider value={{ profil, handleApiError }}>
      {error && (
        <p
          role="alert"
          className="bg-red-100 px-6 py-2 text-center text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          Impossible de vérifier la session : {error}
        </p>
      )}
      {children}
    </SessionContext.Provider>
  );
}
