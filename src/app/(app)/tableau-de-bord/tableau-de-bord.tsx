"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { PrioriteBadge, StatutBadge } from "@/components/badges";
import { useSession } from "@/components/session-provider";
import {
  ApiError,
  fetchStats,
  PRIORITES,
  STATUT_LABELS,
  STATUTS,
  type Stats,
  type Statut,
} from "@/lib/api";

type State =
  | { kind: "loading" }
  | { kind: "loaded"; stats: Stats }
  | { kind: "error"; message: string };

/** Résultat d'un chargement, avec le numéro de chargement qui l'a produit. */
type Result = Exclude<State, { kind: "loading" }> & { version: number };

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "short",
  timeStyle: "medium",
});
const formatDate = (iso: string) => dateFormat.format(new Date(iso));
// L'API arrondit au dixième d'heure : un incident résolu en quelques minutes vaut 0.
const formatHeures = (heures: number | null) => {
  if (heures === null) return "—";
  if (heures < 0.1) return "< 0,1 h";
  return `${heures.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} h`;
};

const CARD =
  "rounded-2xl border border-black/[.08] bg-white p-5 dark:border-white/[.145] dark:bg-black";
const BUTTON_SECONDARY =
  "rounded-full border border-black/[.15] px-4 py-2 text-sm font-medium transition-colors hover:bg-black/[.04] disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[.2] dark:hover:bg-white/[.06]";

const STATUT_BARRES: Record<Statut, string> = {
  OPEN: "bg-amber-400",
  IN_PROGRESS: "bg-sky-500",
  RESOLVED: "bg-emerald-500",
};

/**
 * TP2-04 · Tableau de bord (ADMIN et SUPERVISOR). Tous les chiffres viennent de
 * GET /api/stats, recalculés depuis la base à chaque chargement : rien n'est codé en dur.
 */
export function TableauDeBord() {
  const { handleApiError } = useSession();
  // Chaque clic sur « Actualiser » incrémente la version et relance le calcul.
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const state: State = result?.version === version ? result : { kind: "loading" };

  useEffect(() => {
    const controller = new AbortController();
    fetchStats(controller.signal)
      .then((stats) => setResult({ kind: "loaded", stats, version }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        handleApiError(error);
        setResult({ kind: "error", message: messageErreur(error), version });
      });
    return () => controller.abort();
  }, [version, handleApiError]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tableau de bord</h1>
          <p className="text-sm text-zinc-500">
            {state.kind === "loaded"
              ? `Indicateurs calculés le ${formatDate(state.stats.genereLe)}`
              : "Indicateurs calculés à partir des incidents enregistrés."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setVersion((v) => v + 1)}
          disabled={state.kind === "loading"}
          className={BUTTON_SECONDARY}
        >
          Actualiser
        </button>
      </div>

      {state.kind === "loading" && (
        <p className="text-sm text-zinc-500">Chargement…</p>
      )}
      {state.kind === "error" && (
        <p
          role="alert"
          className="rounded-lg bg-red-100 px-3 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {state.message}
        </p>
      )}
      {state.kind === "loaded" && <Indicateurs stats={state.stats} />}
    </>
  );
}

function Indicateurs({ stats }: { stats: Stats }) {
  const critiques = stats.critiquesNonResolus;
  const maxService = Math.max(1, ...stats.parService.map((s) => s.total));

  return (
    <>
      {/* Indicateurs 1, 3 et 4 : chiffres clés */}
      <section className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Chiffre libelle="Incidents au total" valeur={stats.total} />
        <Chiffre
          libelle="Critiques non résolus"
          valeur={critiques.nombre}
          alerte={critiques.nombre > 0}
        />
        {STATUTS.map((statut) => (
          <Chiffre
            key={statut}
            libelle={STATUT_LABELS[statut]}
            valeur={stats.parStatut[statut]}
          />
        ))}
      </section>

      {/* Indicateur 4 : liste d'alerte */}
      <section className={CARD}>
        <h2 className="mb-1 font-semibold">Incidents critiques non résolus</h2>
        <p className="mb-4 text-sm text-zinc-500">
          Priorité critique, au statut ouvert ou en cours. Le plus ancien en premier.
        </p>
        {critiques.incidents.length === 0 ? (
          <p className="text-sm text-emerald-700 dark:text-emerald-300">
            Aucun incident critique non résolu.
          </p>
        ) : (
          <ul className="divide-y divide-black/[.08] dark:divide-white/[.145]">
            {critiques.incidents.map((incident) => (
              <li
                key={incident.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm"
              >
                <span className="text-zinc-500">#{incident.id}</span>
                <Link
                  href={`/incidents/${incident.id}`}
                  className="flex-1 font-medium hover:underline"
                >
                  {incident.titre}
                </Link>
                <StatutBadge statut={incident.statut} />
                <span className="text-zinc-500">
                  Déclaré le {formatDate(incident.dateCreation)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Indicateur 3 : répartition par statut */}
        <section className={CARD}>
          <h2 className="mb-4 font-semibold">Répartition par statut</h2>
          <div className="flex flex-col gap-3">
            {STATUTS.map((statut) => (
              <Barre
                key={statut}
                libelle={<StatutBadge statut={statut} />}
                valeur={stats.parStatut[statut]}
                max={stats.total}
                couleur={STATUT_BARRES[statut]}
              />
            ))}
          </div>
        </section>

        {/* Indicateur 2 : répartition par priorité */}
        <section className={CARD}>
          <h2 className="mb-4 font-semibold">Répartition par priorité</h2>
          <div className="flex flex-col gap-3">
            {[...PRIORITES].reverse().map((priorite) => (
              <Barre
                key={priorite}
                libelle={<PrioriteBadge priorite={priorite} />}
                valeur={stats.parPriorite[priorite]}
                max={stats.total}
                couleur="bg-zinc-500"
              />
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Indicateur 5 : incidents par service */}
        <section className={CARD}>
          <h2 className="mb-4 font-semibold">Incidents par service</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-zinc-500">
                <th className="pb-2 font-medium">Service</th>
                <th className="pb-2 text-right font-medium">Total</th>
                <th className="pb-2 text-right font-medium">Non résolus</th>
              </tr>
            </thead>
            <tbody>
              {stats.parService.map((service) => (
                <tr
                  key={service.serviceId}
                  className="border-t border-black/[.08] dark:border-white/[.145]"
                >
                  <td className="py-2">
                    <span className="block">{service.nom}</span>
                    <span className="mt-1 block h-1.5 rounded-full bg-black/[.06] dark:bg-white/[.1]">
                      <span
                        className="block h-1.5 rounded-full bg-zinc-500"
                        style={{ width: `${(service.total / maxService) * 100}%` }}
                      />
                    </span>
                  </td>
                  <td className="py-2 text-right tabular-nums">{service.total}</td>
                  <td className="py-2 text-right tabular-nums">{service.nonResolus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Indicateur 6 : délai moyen de résolution */}
        <section className={CARD}>
          <h2 className="mb-1 font-semibold">Délai moyen de résolution</h2>
          <p className="mb-4 text-sm text-zinc-500">
            Incidents résolus uniquement. « — » : aucun incident résolu pour cette priorité.
          </p>
          <dl className="flex flex-col gap-3 text-sm">
            {[...PRIORITES].reverse().map((priorite) => (
              <div key={priorite} className="flex items-center justify-between">
                <dt>
                  <PrioriteBadge priorite={priorite} />
                </dt>
                <dd className="tabular-nums">
                  {formatHeures(stats.delaiMoyenResolutionHeures[priorite])}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}

function Chiffre({
  libelle,
  valeur,
  alerte = false,
}: {
  libelle: string;
  valeur: number;
  alerte?: boolean;
}) {
  return (
    <div
      className={`${CARD} ${alerte ? "border-red-300 bg-red-50 dark:border-red-500/50 dark:bg-red-950/40" : ""}`}
    >
      <p className="text-sm text-zinc-500">{libelle}</p>
      <p
        className={`mt-1 text-3xl font-semibold tabular-nums ${alerte ? "text-red-700 dark:text-red-300" : ""}`}
      >
        {valeur}
      </p>
    </div>
  );
}

function Barre({
  libelle,
  valeur,
  max,
  couleur,
}: {
  libelle: ReactNode;
  valeur: number;
  max: number;
  couleur: string;
}) {
  const largeur = max > 0 ? (valeur / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-24 shrink-0">{libelle}</span>
      <span className="h-2 flex-1 rounded-full bg-black/[.06] dark:bg-white/[.1]">
        <span
          className={`block h-2 rounded-full ${couleur}`}
          style={{ width: `${largeur}%` }}
        />
      </span>
      <span className="w-8 text-right tabular-nums">{valeur}</span>
    </div>
  );
}

function messageErreur(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) {
    return "Le tableau de bord est réservé aux administrateurs et aux superviseurs.";
  }
  return error instanceof Error ? error.message : String(error);
}
