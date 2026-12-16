"use client";

import { useEffect, useState } from "react";
import { API_URL, fetchHealth, type HealthStatus } from "@/lib/api";

type State =
  | { kind: "loading" }
  | { kind: "success"; health: HealthStatus }
  | { kind: "unreachable"; message: string };

/** Affiche l'état du backend en appelant GET /health depuis le navigateur. */
export function ApiStatus() {
  const [state, setState] = useState<State>({ kind: "loading" });
  // Incrémenté par le bouton « Rafraîchir » pour relancer l'appel.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchHealth(controller.signal)
      .then((health) => setState({ kind: "success", health }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          kind: "unreachable",
          message: error instanceof Error ? error.message : String(error),
        });
      });
    return () => controller.abort();
  }, [attempt]);

  const refresh = () => {
    setState({ kind: "loading" });
    setAttempt((n) => n + 1);
  };

  const { label, color } = badge(state);

  return (
    <section className="w-full rounded-2xl border border-black/[.08] p-6 dark:border-white/[.145]">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">État de l&apos;API</h2>
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${color}`}
        >
          <span className="h-2 w-2 rounded-full bg-current" />
          {label}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-zinc-500">URL</dt>
        <dd className="font-mono">{API_URL}/health</dd>
        {state.kind === "success" && (
          <>
            <dt className="text-zinc-500">Version</dt>
            <dd className="font-mono">{state.health.version}</dd>
            <dt className="text-zinc-500">Base de données</dt>
            <dd>{state.health.database === "up" ? "disponible" : "indisponible"}</dd>
            <dt className="text-zinc-500">En ligne depuis</dt>
            <dd>{state.health.uptime} s</dd>
          </>
        )}
        {state.kind === "unreachable" && (
          <>
            <dt className="text-zinc-500">Erreur</dt>
            <dd>{state.message}</dd>
          </>
        )}
      </dl>

      <button
        type="button"
        onClick={refresh}
        disabled={state.kind === "loading"}
        className="mt-6 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-80 disabled:opacity-50"
      >
        Rafraîchir
      </button>
    </section>
  );
}

function badge(state: State): { label: string; color: string } {
  if (state.kind === "loading") {
    return { label: "Vérification…", color: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300" };
  }
  if (state.kind === "unreachable") {
    return { label: "Injoignable", color: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" };
  }
  if (state.health.status === "ok") {
    return { label: "En ligne", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" };
  }
  return { label: "Dégradée", color: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" };
}
