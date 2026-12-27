"use client";

import { useEffect, useState } from "react";
import { fetchHealth, type HealthStatus } from "@/lib/api";

type State =
  | { kind: "loading" }
  | { kind: "success"; health: HealthStatus }
  | { kind: "unreachable" };

const REFRESH_MS = 30_000;

/**
 * Indicateur compact de l'état du backend (GET /health), affiché dans l'en-tête.
 * Rafraîchi toutes les 30 s ; le détail (version, base, uptime) est dans l'infobulle.
 */
export function ApiStatus() {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let controller = new AbortController();
    const check = () => {
      controller.abort();
      controller = new AbortController();
      const { signal } = controller;
      fetchHealth(signal)
        .then((health) => setState({ kind: "success", health }))
        .catch(() => {
          if (!signal.aborted) setState({ kind: "unreachable" });
        });
    };
    check();
    const timer = setInterval(check, REFRESH_MS);
    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, []);

  const { label, color, title } = describe(state);
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${color}`}
    >
      <span className="h-2 w-2 rounded-full bg-current" />
      {label}
    </span>
  );
}

/** En production, la version est le SHA du commit : 7 caractères suffisent, l'infobulle le donne en entier. */
const versionCourte = (version: string) =>
  /^[0-9a-f]{40}$/.test(version) ? version.slice(0, 7) : version;

function describe(state: State): { label: string; color: string; title: string } {
  if (state.kind === "loading") {
    return {
      label: "API…",
      color: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
      title: "Vérification de l'API",
    };
  }
  if (state.kind === "unreachable") {
    return {
      label: "API injoignable",
      color: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
      title: "GET /health ne répond pas",
    };
  }
  const { health } = state;
  const title = `Version ${health.version} · base ${health.database === "up" ? "disponible" : "indisponible"} · en ligne depuis ${health.uptime} s`;
  if (health.status === "ok") {
    return {
      label: `API en ligne · v${versionCourte(health.version)}`,
      color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
      title,
    };
  }
  return {
    label: "API dégradée",
    color: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    title,
  };
}
