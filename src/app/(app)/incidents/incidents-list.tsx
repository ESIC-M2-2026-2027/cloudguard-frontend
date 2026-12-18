"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PrioriteBadge, StatutBadge } from "@/components/badges";
import { useSession } from "@/components/session-provider";
import {
  fetchIncidents,
  fetchServices,
  peutDeclarer,
  PRIORITE_LABELS,
  PRIORITES,
  STATUT_LABELS,
  STATUTS,
  type Incident,
  type IncidentFilters,
  type Priorite,
  type Service,
  type Statut,
} from "@/lib/api";

type State =
  | { kind: "loading" }
  | { kind: "loaded"; incidents: Incident[] }
  | { kind: "error"; message: string };

/** Résultat d'un chargement, avec les filtres qui l'ont produit. */
type Result = Exclude<State, { kind: "loading" }> & { key: string };

// Ex. « 17/12/26 14:11 » : court, pour que la colonne tienne dans le tableau.
const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const SELECT =
  "rounded-lg border border-black/[.15] bg-white px-3 py-2 text-sm dark:border-white/[.2] dark:bg-zinc-900";

/** UC4 · Liste des incidents. Les filtres sont gardés dans l'URL (?statut=&priorite=&serviceId=). */
export function IncidentsList() {
  const { profil, handleApiError } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = useMemo(() => readFilters(searchParams), [searchParams]);
  const creeId = Number(searchParams.get("cree")) || null;

  const [services, setServices] = useState<Service[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  // Tant que le résultat ne correspond pas aux filtres de l'URL, on affiche « Chargement… ».
  const key = JSON.stringify(filters);
  const state: State = result?.key === key ? result : { kind: "loading" };

  useEffect(() => {
    const controller = new AbortController();
    fetchServices(controller.signal)
      .then(setServices)
      .catch(handleApiError);
    return () => controller.abort();
  }, [handleApiError]);

  useEffect(() => {
    const controller = new AbortController();
    const resultKey = JSON.stringify(filters);
    fetchIncidents(filters, controller.signal)
      .then((incidents) => setResult({ kind: "loaded", incidents, key: resultKey }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        handleApiError(error);
        setResult({
          kind: "error",
          message: error instanceof Error ? error.message : String(error),
          key: resultKey,
        });
      });
    return () => controller.abort();
  }, [filters, handleApiError]);

  const setFilter = (name: keyof IncidentFilters, value: string) => {
    const params = new URLSearchParams(searchParams);
    params.delete("cree"); // le message de création ne concerne que l'affichage d'arrivée
    if (value) params.set(name, value);
    else params.delete(name);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };

  const hasFilters = Boolean(filters.statut || filters.priorite || filters.serviceId);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Incidents</h1>
          <p className="text-sm text-zinc-500">
            {state.kind === "loaded"
              ? `${state.incidents.length} incident${state.incidents.length > 1 ? "s" : ""}${hasFilters ? " (filtrés)" : ""}`
              : "Incidents déclarés sur les services surveillés."}
          </p>
        </div>
        {(!profil || peutDeclarer(profil.role)) && (
          <Link
            href="/incidents/nouveau"
            className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-80"
          >
            Déclarer un incident
          </Link>
        )}
      </div>

      {creeId && (
        <p
          role="status"
          className="rounded-lg bg-emerald-100 px-3 py-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
        >
          Incident n°{creeId} déclaré.{" "}
          <Link href={`/incidents/${creeId}`} className="font-medium underline underline-offset-4">
            Voir la fiche
          </Link>
        </p>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500">
          Statut
          <select
            value={filters.statut ?? ""}
            onChange={(e) => setFilter("statut", e.target.value)}
            className={SELECT}
          >
            <option value="">Tous</option>
            {STATUTS.map((s) => (
              <option key={s} value={s}>
                {STATUT_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500">
          Priorité
          <select
            value={filters.priorite ?? ""}
            onChange={(e) => setFilter("priorite", e.target.value)}
            className={SELECT}
          >
            <option value="">Toutes</option>
            {PRIORITES.map((p) => (
              <option key={p} value={p}>
                {PRIORITE_LABELS[p]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-zinc-500">
          Service
          <select
            value={filters.serviceId ?? ""}
            onChange={(e) => setFilter("serviceId", e.target.value)}
            className={SELECT}
          >
            <option value="">Tous</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nom}
              </option>
            ))}
          </select>
        </label>
        {hasFilters && (
          <button
            type="button"
            onClick={() => router.replace(pathname)}
            className="px-2 py-2 text-sm text-zinc-600 underline underline-offset-4 dark:text-zinc-400"
          >
            Effacer les filtres
          </button>
        )}
      </div>

      <section className="overflow-x-auto rounded-2xl border border-black/[.08] bg-white dark:border-white/[.145] dark:bg-black">
        {state.kind === "loading" && <p className="p-6 text-sm text-zinc-500">Chargement…</p>}
        {state.kind === "error" && (
          <p role="alert" className="p-6 text-sm text-red-700 dark:text-red-300">
            {state.message}
          </p>
        )}
        {state.kind === "loaded" && state.incidents.length === 0 && (
          <p className="p-6 text-sm text-zinc-500">
            {hasFilters ? "Aucun incident ne correspond à ces filtres." : "Aucun incident déclaré pour le moment."}
          </p>
        )}
        {state.kind === "loaded" && state.incidents.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/[.08] text-xs text-zinc-500 dark:border-white/[.145]">
              <tr>
                <th className="px-3 py-3 font-medium">N°</th>
                <th className="px-3 py-3 font-medium">Titre</th>
                <th className="px-3 py-3 font-medium">Service</th>
                <th className="px-3 py-3 font-medium">Priorité</th>
                <th className="px-3 py-3 font-medium">Statut</th>
                <th className="px-3 py-3 font-medium">Affecté à</th>
                <th className="px-3 py-3 font-medium">Déclaré par</th>
                <th className="px-3 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {state.incidents.map((incident) => (
                <tr
                  key={incident.id}
                  className={`border-b border-black/[.05] last:border-0 dark:border-white/[.08] ${
                    incident.id === creeId ? "bg-emerald-50 dark:bg-emerald-950/40" : ""
                  }`}
                >
                  <td className="px-3 py-3 font-mono text-xs text-zinc-500">{incident.id}</td>
                  <td className="px-3 py-3">
                    <Link
                      href={`/incidents/${incident.id}`}
                      className="block font-medium underline-offset-4 hover:underline"
                    >
                      {incident.titre}
                    </Link>
                    <span className="block max-w-64 truncate text-xs text-zinc-500">
                      {incident.description}
                    </span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">{incident.service.nom}</td>
                  <td className="px-3 py-3">
                    <PrioriteBadge priorite={incident.priorite} />
                  </td>
                  <td className="px-3 py-3">
                    <StatutBadge statut={incident.statut} />
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    {incident.affecteA ? (
                      `${incident.affecteA.prenom} ${incident.affecteA.nom}`
                    ) : (
                      <span className="text-zinc-400">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    {incident.creePar.prenom} {incident.creePar.nom}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-zinc-500 tabular-nums">
                    {dateFormat.format(new Date(incident.dateCreation))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}

/** Lit les filtres de l'URL ; une valeur inconnue est ignorée plutôt que d'envoyer un 400. */
function readFilters(params: { get(name: string): string | null }): IncidentFilters {
  const statut = params.get("statut");
  const priorite = params.get("priorite");
  const serviceId = Number(params.get("serviceId"));
  return {
    statut: STATUTS.includes(statut as Statut) ? (statut as Statut) : undefined,
    priorite: PRIORITES.includes(priorite as Priorite) ? (priorite as Priorite) : undefined,
    serviceId: Number.isInteger(serviceId) && serviceId > 0 ? serviceId : undefined,
  };
}
