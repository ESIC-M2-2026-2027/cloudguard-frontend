"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { PrioriteBadge, StatutBadge } from "@/components/badges";
import { useSession } from "@/components/session-provider";
import {
  ApiError,
  fetchIncident,
  fetchTechniciens,
  PRIORITE_LABELS,
  PRIORITES,
  STATUT_LABELS,
  updateIncident,
  type HistoriqueEntry,
  type IncidentDetail as Detail,
  type IncidentPatch,
  type Priorite,
  type Profil,
  type Statut,
  type Technicien,
} from "@/lib/api";

type State =
  | { kind: "loading" }
  | { kind: "loaded"; incident: Detail }
  | { kind: "error"; message: string };

/** Résultat d'un chargement, avec l'id qui l'a produit (pas de setState synchrone dans l'effet). */
type Result = Exclude<State, { kind: "loading" }> & { id: number };

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "short",
  timeStyle: "short",
});
const formatDate = (iso: string) => dateFormat.format(new Date(iso));

/** Libellé des boutons de changement de statut (étape suivante du cycle). */
const BOUTON_STATUT: Record<Statut, string> = {
  OPEN: "Rouvrir",
  IN_PROGRESS: "Prendre en charge",
  RESOLVED: "Marquer comme résolu",
};

const CARD =
  "rounded-2xl border border-black/[.08] bg-white p-5 dark:border-white/[.145] dark:bg-black";
const SELECT =
  "h-10 min-w-0 flex-1 rounded-lg border border-black/[.15] bg-white px-3 text-sm dark:border-white/[.2] dark:bg-zinc-900";
const BUTTON_PRIMARY =
  "rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40";
const BUTTON_SECONDARY =
  "rounded-full border border-black/[.15] px-4 py-2 text-sm font-medium transition-colors hover:bg-black/[.04] disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/[.2] dark:hover:bg-white/[.06]";

/** UC5 à UC8 · Fiche d'un incident et actions permises selon le rôle (calculées par l'API). */
export function IncidentDetail({ id: idParam }: { id: string }) {
  const { profil, handleApiError } = useSession();
  const id = Number(idParam);
  const idValide = Number.isInteger(id) && id > 0;

  const [result, setResult] = useState<Result | null>(null);
  const state: State = !idValide
    ? { kind: "error", message: `« ${idParam} » n'est pas un numéro d'incident.` }
    : result?.id === id
      ? result
      : { kind: "loading" };

  useEffect(() => {
    if (!idValide) return;
    const controller = new AbortController();
    fetchIncident(id, controller.signal)
      .then((incident) => setResult({ kind: "loaded", incident, id }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        handleApiError(error);
        setResult({ kind: "error", message: messageErreur(error), id });
      });
    return () => controller.abort();
  }, [id, idValide, handleApiError]);

  return (
    <>
      <Link
        href="/incidents"
        className="w-fit text-sm text-zinc-600 underline-offset-4 hover:underline dark:text-zinc-400"
      >
        ← Retour aux incidents
      </Link>

      {state.kind === "loading" && <p className="text-sm text-zinc-500">Chargement…</p>}
      {state.kind === "error" && (
        <p role="alert" className="rounded-lg bg-red-100 px-3 py-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {state.message}
        </p>
      )}
      {state.kind === "loaded" && (
        <Fiche
          incident={state.incident}
          profil={profil}
          onUpdated={(incident) => setResult({ kind: "loaded", incident, id })}
        />
      )}
    </>
  );
}

function Fiche({
  incident,
  profil,
  onUpdated,
}: {
  incident: Detail;
  profil: Profil | null;
  onUpdated: (incident: Detail) => void;
}) {
  return (
    <>
      <header className="flex flex-col gap-2">
        <p className="font-mono text-xs text-zinc-500">Incident n°{incident.id}</p>
        <h1 className="text-2xl font-semibold tracking-tight">{incident.titre}</h1>
        <div className="flex flex-wrap gap-2">
          <StatutBadge statut={incident.statut} />
          <PrioriteBadge priorite={incident.priorite} />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className={CARD}>
            <h2 className="mb-2 text-sm font-semibold">Description</h2>
            <p className="text-sm whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
              {incident.description}
            </p>
          </section>
          <Historique lignes={incident.historique} />
        </div>

        <div className="flex flex-col gap-6">
          <section className={CARD}>
            <h2 className="mb-3 text-sm font-semibold">Informations</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <Info label="Service">{incident.service.nom}</Info>
              <Info label="Déclaré par">
                {incident.creePar.prenom} {incident.creePar.nom}
              </Info>
              <Info label="Affecté à">
                {incident.affecteA ? (
                  `${incident.affecteA.prenom} ${incident.affecteA.nom}`
                ) : (
                  <span className="text-zinc-500">Personne</span>
                )}
              </Info>
              <Info label="Créé le">{formatDate(incident.dateCreation)}</Info>
              <Info label="Mis à jour">{formatDate(incident.dateMiseAJour)}</Info>
              {incident.dateResolution && (
                <Info label="Résolu le">{formatDate(incident.dateResolution)}</Info>
              )}
            </dl>
          </section>
          <Actions incident={incident} profil={profil} onUpdated={onUpdated} />
        </div>
      </div>
    </>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-zinc-500">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}

/** Boutons affichés selon `incident.actions` ; l'API refuse de toute façon (403) le reste. */
function Actions({
  incident,
  profil,
  onUpdated,
}: {
  incident: Detail;
  profil: Profil | null;
  onUpdated: (incident: Detail) => void;
}) {
  const { handleApiError } = useSession();
  const { actions } = incident;
  const [pending, setPending] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);

  const [techniciens, setTechniciens] = useState<Technicien[]>([]);
  const [technicienId, setTechnicienId] = useState(String(incident.affecteA?.id ?? ""));
  const [priorite, setPriorite] = useState<Priorite>(incident.priorite);

  useEffect(() => {
    if (!actions.peutAffecter) return;
    const controller = new AbortController();
    fetchTechniciens(controller.signal)
      .then(setTechniciens)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        handleApiError(error);
        setErreur(messageErreur(error));
      });
    return () => controller.abort();
  }, [actions.peutAffecter, handleApiError]);

  const envoyer = async (patch: IncidentPatch, message: string) => {
    setPending(true);
    setErreur(null);
    setSucces(null);
    try {
      const misAJour = await updateIncident(incident.id, patch);
      onUpdated(misAJour);
      setTechnicienId(String(misAJour.affecteA?.id ?? ""));
      setPriorite(misAJour.priorite);
      setSucces(message);
    } catch (error) {
      handleApiError(error);
      setErreur(messageErreur(error));
    } finally {
      setPending(false);
    }
  };

  const aucuneAction =
    actions.statutsSuivants.length === 0 && !actions.peutAffecter && !actions.peutChangerPriorite;
  const affecteActuel = String(incident.affecteA?.id ?? "");

  return (
    <section className={CARD}>
      <h2 className="mb-3 text-sm font-semibold">Actions</h2>

      {aucuneAction && (
        <p className="text-sm text-zinc-500">{raisonLectureSeule(incident, profil)}</p>
      )}

      <div className="flex flex-col gap-5">
        {actions.statutsSuivants.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {actions.statutsSuivants.map((statut) => (
              <button
                key={statut}
                type="button"
                disabled={pending}
                onClick={() =>
                  envoyer({ statut }, `Statut passé à « ${STATUT_LABELS[statut]} ».`)
                }
                className={BUTTON_PRIMARY}
              >
                {BOUTON_STATUT[statut]}
              </button>
            ))}
          </div>
        )}

        {actions.peutAffecter && incident.statut === "OPEN" && !incident.affecteA && (
          <p className="text-xs text-zinc-500">
            Affectez l&apos;incident à un technicien pour qu&apos;il puisse être pris en charge.
          </p>
        )}

        {actions.peutAffecter && (
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const choisi = techniciens.find((t) => String(t.id) === technicienId);
              envoyer(
                { assigned_to: choisi ? choisi.id : null },
                choisi
                  ? `Incident affecté à ${choisi.prenom} ${choisi.nom}.`
                  : "Affectation retirée.",
              );
            }}
          >
            <label htmlFor="technicien" className="text-xs font-medium text-zinc-500">
              Technicien affecté
            </label>
            <div className="flex gap-2">
              <select
                id="technicien"
                value={technicienId}
                onChange={(e) => setTechnicienId(e.target.value)}
                className={SELECT}
              >
                {/* Un incident en cours doit rester affecté : pas d'option « personne ». */}
                {incident.statut === "OPEN" && <option value="">Personne</option>}
                {techniciens.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.prenom} {t.nom}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={pending || technicienId === affecteActuel}
                className={BUTTON_SECONDARY}
              >
                Affecter
              </button>
            </div>
          </form>
        )}

        {actions.peutChangerPriorite && (
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              envoyer({ priorite }, `Priorité passée à « ${PRIORITE_LABELS[priorite]} ».`);
            }}
          >
            <label htmlFor="priorite" className="text-xs font-medium text-zinc-500">
              Priorité
            </label>
            <div className="flex gap-2">
              <select
                id="priorite"
                value={priorite}
                onChange={(e) => setPriorite(e.target.value as Priorite)}
                className={SELECT}
              >
                {PRIORITES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITE_LABELS[p]}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={pending || priorite === incident.priorite}
                className={BUTTON_SECONDARY}
              >
                Modifier
              </button>
            </div>
          </form>
        )}

        {erreur && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {erreur}
          </p>
        )}
        {succes && (
          <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
            {succes}
          </p>
        )}
      </div>
    </section>
  );
}

/** Pourquoi l'utilisateur ne peut rien modifier (affiché à la place des boutons). */
function raisonLectureSeule(incident: Detail, profil: Profil | null): string {
  if (incident.statut === "RESOLVED") return "Incident résolu : il n'est plus modifiable.";
  if (profil?.role === "SUPERVISOR") return "En tant que superviseur, vous consultez les incidents sans les modifier.";
  if (profil?.role === "TECHNICIAN") {
    return incident.affecteA
      ? "Cet incident est affecté à un autre technicien."
      : "Cet incident ne vous est pas encore affecté.";
  }
  return "Aucune action disponible.";
}

function Historique({ lignes }: { lignes: HistoriqueEntry[] }) {
  return (
    <section className={CARD}>
      <h2 className="mb-3 text-sm font-semibold">Historique</h2>
      <ol className="flex flex-col gap-3 border-l border-black/[.1] pl-4 dark:border-white/[.15]">
        {lignes.map((ligne) => (
          <li key={ligne.id} className="relative text-sm">
            <span className="absolute top-1.5 -left-[1.3rem] size-2 rounded-full bg-zinc-400 dark:bg-zinc-500" />
            <p>
              <span className="font-medium">
                {ligne.changePar.prenom} {ligne.changePar.nom}
              </span>{" "}
              {decrire(ligne)}
            </p>
            <p className="text-xs text-zinc-500 tabular-nums">{formatDate(ligne.date)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const libelleStatut = (v: string | null) => (v ? (STATUT_LABELS[v as Statut] ?? v) : "—");
const libellePriorite = (v: string | null) =>
  v ? (PRIORITE_LABELS[v as Priorite] ?? v) : "—";

function decrire({ action, ancienneValeur, nouvelleValeur }: HistoriqueEntry): string {
  switch (action) {
    case "CREATION":
      return "a déclaré l'incident.";
    case "AFFECTATION":
      if (!nouvelleValeur) return `a retiré l'affectation (${ancienneValeur}).`;
      return ancienneValeur
        ? `a réaffecté l'incident de ${ancienneValeur} à ${nouvelleValeur}.`
        : `a affecté l'incident à ${nouvelleValeur}.`;
    case "CHANGEMENT_PRIORITE":
      return `a changé la priorité : ${libellePriorite(ancienneValeur)} → ${libellePriorite(nouvelleValeur)}.`;
    case "CHANGEMENT_STATUT":
      return `a changé le statut : ${libelleStatut(ancienneValeur)} → ${libelleStatut(nouvelleValeur)}.`;
    default:
      return `${action} : ${ancienneValeur ?? "—"} → ${nouvelleValeur ?? "—"}.`;
  }
}

function messageErreur(error: unknown): string {
  if (error instanceof ApiError && error.status === 404) return "Cet incident n'existe pas.";
  return error instanceof Error ? error.message : String(error);
}
