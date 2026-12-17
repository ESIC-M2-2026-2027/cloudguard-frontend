"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchMe, logout, ROLE_LABELS, type Profil } from "@/lib/api";

type State =
  | { kind: "loading" }
  | { kind: "connected"; profil: Profil }
  | { kind: "error"; message: string };

/**
 * Affiche l'utilisateur connecté (GET /auth/me).
 * Sans session valide (401), redirige vers la page de connexion.
 */
export function SessionCard() {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    fetchMe(controller.signal)
      .then((profil) => {
        if (profil) setState({ kind: "connected", profil });
        else router.replace("/login");
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          kind: "error",
          message: error instanceof Error ? error.message : String(error),
        });
      });
    return () => controller.abort();
  }, [router]);

  const onLogout = async () => {
    await logout().catch(() => {});
    router.replace("/login");
  };

  return (
    <section className="w-full rounded-2xl border border-black/[.08] p-6 dark:border-white/[.145]">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Mon profil</h2>
        {state.kind === "connected" && (
          <button
            type="button"
            onClick={onLogout}
            className="rounded-full border border-black/[.15] px-4 py-1.5 text-sm font-medium transition-colors hover:bg-black/[.04] dark:border-white/[.2] dark:hover:bg-white/[.06]"
          >
            Se déconnecter
          </button>
        )}
      </div>

      {state.kind === "loading" && (
        <p className="mt-4 text-sm text-zinc-500">Chargement…</p>
      )}
      {state.kind === "error" && (
        <p className="mt-4 text-sm text-red-700 dark:text-red-300">{state.message}</p>
      )}
      {state.kind === "connected" && (
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-zinc-500">Nom</dt>
          <dd>
            {state.profil.prenom} {state.profil.nom}
          </dd>
          <dt className="text-zinc-500">Email</dt>
          <dd className="font-mono">{state.profil.email}</dd>
          <dt className="text-zinc-500">Rôle</dt>
          <dd>{ROLE_LABELS[state.profil.role]}</dd>
        </dl>
      )}
    </section>
  );
}
