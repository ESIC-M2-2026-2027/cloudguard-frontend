"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useSession } from "@/components/session-provider";
import {
  createIncident,
  fetchServices,
  peutDeclarer,
  PRIORITE_LABELS,
  PRIORITES,
  ValidationError,
  type Priorite,
  type Service,
} from "@/lib/api";

const TITRE_MAX = 200;
const CHAMPS = ["titre", "description", "priorite", "serviceId"] as const;
type Champ = (typeof CHAMPS)[number];
type Erreurs = Partial<Record<Champ, string>>;

const INPUT =
  "rounded-lg border px-3 py-2 font-normal dark:bg-zinc-900 aria-[invalid=true]:border-red-500 border-black/[.15] dark:border-white/[.2]";
// Même hauteur pour le champ texte et les menus (le navigateur ignore le padding des <select>).
const ONE_LINE = `${INPUT} h-10`;

/** UC3 · Déclarer un incident. Le statut (OPEN) et le déclarant sont fixés par l'API. */
export function IncidentForm() {
  const { profil, handleApiError } = useSession();
  const router = useRouter();

  const [services, setServices] = useState<Service[] | null>(null);
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [priorite, setPriorite] = useState<Priorite | "">("");
  const [serviceId, setServiceId] = useState("");
  const [erreurs, setErreurs] = useState<Erreurs>({});
  const [erreurGenerale, setErreurGenerale] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchServices(controller.signal)
      .then(setServices)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        handleApiError(error);
        setErreurGenerale("Impossible de charger la liste des services.");
      });
    return () => controller.abort();
  }, [handleApiError]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErreurGenerale(null);

    const locales = valider({ titre, description, priorite, serviceId });
    setErreurs(locales);
    if (Object.keys(locales).length > 0) return;

    setPending(true);
    try {
      const incident = await createIncident({
        titre: titre.trim(),
        description: description.trim(),
        priorite: priorite as Priorite,
        serviceId: Number(serviceId),
      });
      router.push(`/incidents?cree=${incident.id}`);
    } catch (error) {
      handleApiError(error);
      if (error instanceof ValidationError) {
        // L'API renvoie un message par champ, qui commence par le nom du champ.
        const parChamp: Erreurs = {};
        const autres: string[] = [];
        for (const message of error.messages) {
          const champ = CHAMPS.find((c) => message.startsWith(c));
          if (champ) parChamp[champ] = message;
          else autres.push(message);
        }
        setErreurs(parChamp);
        setErreurGenerale(autres.length > 0 ? autres.join(" · ") : null);
      } else {
        setErreurGenerale(
          error instanceof Error ? error.message : "Impossible de joindre l'API.",
        );
      }
      setPending(false);
    }
  };

  // Page ouverte par son URL : l'API refuserait la création (403), on l'explique d'emblée.
  if (profil && !peutDeclarer(profil.role)) {
    return (
      <>
        <h1 className="text-2xl font-semibold tracking-tight">Déclarer un incident</h1>
        <p
          role="alert"
          className="max-w-2xl rounded-lg bg-amber-100 px-3 py-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-300"
        >
          En tant que superviseur, vous consultez les incidents sans en déclarer.{" "}
          <Link href="/incidents" className="font-medium underline underline-offset-4">
            Retour aux incidents
          </Link>
        </p>
      </>
    );
  }

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Déclarer un incident</h1>
        <p className="text-sm text-zinc-500">
          L&apos;incident est créé au statut « Ouvert », à votre nom.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        noValidate
        className="flex max-w-2xl flex-col gap-5 rounded-2xl border border-black/[.08] bg-white p-6 dark:border-white/[.145] dark:bg-black"
      >
        <Champ label="Titre" erreur={erreurs.titre} aide={`${titre.length} / ${TITRE_MAX}`}>
          <input
            name="titre"
            value={titre}
            maxLength={TITRE_MAX}
            onChange={(e) => setTitre(e.target.value)}
            aria-invalid={Boolean(erreurs.titre)}
            placeholder="Ex. Paiements refusés sur la passerelle"
            className={ONE_LINE}
          />
        </Champ>

        <Champ label="Description" erreur={erreurs.description}>
          <textarea
            name="description"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            aria-invalid={Boolean(erreurs.description)}
            placeholder="Que se passe-t-il ? Depuis quand ? Quel impact ?"
            className={INPUT}
          />
        </Champ>

        <div className="grid gap-5 sm:grid-cols-2">
          <Champ label="Priorité" erreur={erreurs.priorite}>
            <select
              name="priorite"
              value={priorite}
              onChange={(e) => setPriorite(e.target.value as Priorite | "")}
              aria-invalid={Boolean(erreurs.priorite)}
              className={ONE_LINE}
            >
              <option value="">Choisir…</option>
              {PRIORITES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITE_LABELS[p]}
                </option>
              ))}
            </select>
          </Champ>

          <Champ label="Service" erreur={erreurs.serviceId}>
            <select
              name="serviceId"
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              disabled={services === null}
              aria-invalid={Boolean(erreurs.serviceId)}
              className={ONE_LINE}
            >
              <option value="">{services === null ? "Chargement…" : "Choisir…"}</option>
              {services?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nom}
                </option>
              ))}
            </select>
          </Champ>
        </div>

        {erreurGenerale && (
          <p
            role="alert"
            className="rounded-lg bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
          >
            {erreurGenerale}
          </p>
        )}

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={pending}
            className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background transition-opacity hover:opacity-80 disabled:opacity-50"
          >
            {pending ? "Envoi…" : "Déclarer l'incident"}
          </button>
          <Link href="/incidents" className="text-sm text-zinc-600 underline underline-offset-4 dark:text-zinc-400">
            Annuler
          </Link>
        </div>
      </form>
    </>
  );
}

function Champ({
  label,
  erreur,
  aide,
  children,
}: {
  label: string;
  erreur?: string;
  aide?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      <span className="flex justify-between">
        {label}
        {aide && <span className="text-xs font-normal text-zinc-500">{aide}</span>}
      </span>
      {children}
      {erreur && <span className="text-xs font-normal text-red-700 dark:text-red-300">{erreur}</span>}
    </label>
  );
}

/** Vérification avant envoi (l'API revérifie tout de son côté). */
function valider(v: {
  titre: string;
  description: string;
  priorite: string;
  serviceId: string;
}): Erreurs {
  const erreurs: Erreurs = {};
  if (!v.titre.trim()) erreurs.titre = "Le titre est obligatoire.";
  else if (v.titre.trim().length > TITRE_MAX)
    erreurs.titre = `Le titre ne doit pas dépasser ${TITRE_MAX} caractères.`;
  if (!v.description.trim()) erreurs.description = "La description est obligatoire.";
  if (!v.priorite) erreurs.priorite = "Choisissez une priorité.";
  if (!v.serviceId) erreurs.serviceId = "Choisissez un service.";
  return erreurs;
}
