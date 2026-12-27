// URL de l'API vue par le navigateur (inlinée au build : variable NEXT_PUBLIC_*).
// Par défaut /api, que src/proxy.ts redirige vers le backend.
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api";

export type HealthStatus = {
  status: "ok" | "error";
  version: string;
  uptime: number;
  timestamp: string;
  database: "up" | "down";
};

/**
 * Appelle GET /health du backend.
 * Le backend répond 200 si tout va bien, 503 (avec le même corps) si la base est indisponible.
 */
export async function fetchHealth(signal?: AbortSignal): Promise<HealthStatus> {
  const response = await fetch(`${API_URL}/health`, {
    cache: "no-store",
    signal,
  });
  if (response.status !== 200 && response.status !== 503) {
    throw new Error(`Réponse inattendue de l'API (HTTP ${response.status})`);
  }
  return (await response.json()) as HealthStatus;
}

// --- Authentification (TP1-07) ---
// La session est un cookie HttpOnly posé par l'API : le code du frontend ne le lit jamais.
// `credentials: "include"` demande au navigateur de l'envoyer avec chaque appel à l'API.

export type Role = "ADMIN" | "TECHNICIAN" | "SUPERVISOR";

export type Profil = {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: Role;
};

/** Erreur renvoyée par l'API, avec son message (déjà générique côté backend). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function apiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as {
    message?: unknown;
  } | null;
  const message =
    typeof body?.message === "string"
      ? body.message
      : `Réponse inattendue de l'API (HTTP ${response.status})`;
  return new ApiError(response.status, message);
}

/** POST /auth/login : l'API pose le cookie de session et renvoie le profil. */
export async function login(email: string, password: string): Promise<Profil> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw await apiError(response);
  return (await response.json()) as Profil;
}

/** GET /auth/me : profil de l'utilisateur connecté, ou null si pas de session (401). */
export async function fetchMe(signal?: AbortSignal): Promise<Profil | null> {
  const response = await fetch(`${API_URL}/auth/me`, {
    credentials: "include",
    cache: "no-store",
    signal,
  });
  if (response.status === 401) return null;
  if (!response.ok) throw await apiError(response);
  return (await response.json()) as Profil;
}

/** POST /auth/logout : l'API efface le cookie de session. */
export async function logout(): Promise<void> {
  const response = await fetch(`${API_URL}/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
  if (!response.ok) throw await apiError(response);
}

/**
 * Rôles qui peuvent déclarer un incident (docs/matrice-droits.md du backend : pas le
 * SUPERVISOR). Sert à masquer le lien ; l'API refuse de toute façon (403).
 */
export const peutDeclarer = (role: Role) => role !== "SUPERVISOR";

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrateur",
  TECHNICIAN: "Technicien",
  SUPERVISOR: "Superviseur",
};

// --- Services et incidents (TP1-10, routes de TP1-09) ---

export const PRIORITES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export type Priorite = (typeof PRIORITES)[number];

export const STATUTS = ["OPEN", "IN_PROGRESS", "RESOLVED"] as const;
export type Statut = (typeof STATUTS)[number];

export const PRIORITE_LABELS: Record<Priorite, string> = {
  LOW: "Basse",
  MEDIUM: "Moyenne",
  HIGH: "Haute",
  CRITICAL: "Critique",
};

export const STATUT_LABELS: Record<Statut, string> = {
  OPEN: "Ouvert",
  IN_PROGRESS: "En cours",
  RESOLVED: "Résolu",
};

export type Service = { id: number; nom: string; description: string | null };

type Personne = { id: number; nom: string; prenom: string };

export type Incident = {
  id: number;
  titre: string;
  description: string;
  priorite: Priorite;
  statut: Statut;
  dateCreation: string;
  dateResolution: string | null;
  dateMiseAJour: string;
  service: { id: number; nom: string };
  creePar: Personne;
  affecteA: Personne | null;
};

export type IncidentFilters = {
  statut?: Statut;
  priorite?: Priorite;
  serviceId?: number;
};

export type NewIncident = {
  titre: string;
  description: string;
  priorite: Priorite;
  serviceId: number;
};

/** Erreur 400 de l'API : `messages` contient un message par champ invalide. */
export class ValidationError extends ApiError {
  constructor(readonly messages: string[]) {
    super(400, messages.join(" · "));
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    cache: "no-store",
  });
  if (response.ok) return (await response.json()) as T;

  const body = (await response.json().catch(() => null)) as {
    message?: unknown;
  } | null;
  if (response.status === 400 && Array.isArray(body?.message)) {
    throw new ValidationError(body.message.map(String));
  }
  const message =
    typeof body?.message === "string"
      ? body.message
      : `Réponse inattendue de l'API (HTTP ${response.status})`;
  throw new ApiError(response.status, message);
}

/** GET /services : services surveillés, triés par nom. */
export function fetchServices(signal?: AbortSignal): Promise<Service[]> {
  return request<Service[]>("/services", { signal });
}

/** GET /incidents : incidents, plus récents d'abord, filtrés si demandé. */
export function fetchIncidents(
  filters: IncidentFilters,
  signal?: AbortSignal,
): Promise<Incident[]> {
  const params = new URLSearchParams();
  if (filters.statut) params.set("statut", filters.statut);
  if (filters.priorite) params.set("priorite", filters.priorite);
  if (filters.serviceId) params.set("serviceId", String(filters.serviceId));
  const query = params.size > 0 ? `?${params}` : "";
  return request<Incident[]>(`/incidents${query}`, { signal });
}

/** POST /incidents : l'API fixe le statut (OPEN) et le déclarant (utilisateur connecté). */
export function createIncident(incident: NewIncident): Promise<Incident> {
  return request<Incident>("/incidents", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(incident),
  });
}

// --- Fiche incident et modification selon le rôle (TP2-02) ---

export type HistoriqueEntry = {
  id: number;
  /** CREATION, AFFECTATION, CHANGEMENT_PRIORITE ou CHANGEMENT_STATUT. */
  action: string;
  ancienneValeur: string | null;
  nouvelleValeur: string | null;
  date: string;
  changePar: Personne;
};

/** Ce que l'utilisateur connecté a le droit de faire : calculé par l'API, selon son rôle. */
export type ActionsPermises = {
  statutsSuivants: Statut[];
  peutAffecter: boolean;
  peutChangerPriorite: boolean;
};

export type IncidentDetail = Incident & {
  historique: HistoriqueEntry[];
  actions: ActionsPermises;
};

/** Champs absents = inchangés ; `assigned_to: null` retire l'affectation (noms de la matrice des droits). */
export type IncidentPatch = {
  statut?: Statut;
  priorite?: Priorite;
  assigned_to?: number | null;
};

export type Technicien = Personne;

/** GET /incidents/:id : fiche, historique et actions permises (404 si inconnu). */
export function fetchIncident(id: number, signal?: AbortSignal): Promise<IncidentDetail> {
  return request<IncidentDetail>(`/incidents/${id}`, { signal });
}

/** PATCH /incidents/:id : 403 si le rôle ne le permet pas, 400 si la transition est refusée. */
export function updateIncident(id: number, patch: IncidentPatch): Promise<IncidentDetail> {
  return request<IncidentDetail>(`/incidents/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
}

/** GET /techniciens : techniciens pour le menu d'affectation (ADMIN uniquement). */
export function fetchTechniciens(signal?: AbortSignal): Promise<Technicien[]> {
  return request<Technicien[]>("/techniciens", { signal });
}

// --- Indicateurs du tableau de bord (TP2-04) ---

export type IncidentCritique = {
  id: number;
  titre: string;
  statut: Statut;
  dateCreation: string;
};

export type StatsParService = {
  serviceId: number;
  nom: string;
  total: number;
  nonResolus: number;
};

/** Réponse de GET /stats : tous les chiffres sont recalculés par l'API depuis la base. */
export type Stats = {
  total: number;
  /** Les 3 statuts, toujours présents (0 si aucun incident). */
  parStatut: Record<Statut, number>;
  /** Les 4 priorités, toujours présentes (0 si aucun incident). */
  parPriorite: Record<Priorite, number>;
  /** Incidents CRITICAL au statut OPEN ou IN_PROGRESS, plus ancien d'abord. */
  critiquesNonResolus: { nombre: number; incidents: IncidentCritique[] };
  /** Tous les services, y compris ceux sans incident. */
  parService: StatsParService[];
  /** Délai moyen de résolution en heures ; null tant qu'aucun incident n'est résolu. */
  delaiMoyenResolutionHeures: Record<Priorite, number | null>;
  /** Heure du calcul côté API (ISO). */
  genereLe: string;
};

/**
 * Rôles qui consultent les indicateurs (docs/matrice-droits.md du backend : ADMIN et
 * SUPERVISOR). Sert à masquer le lien ; l'API refuse de toute façon (403).
 */
export const peutVoirStats = (role: Role) => role !== "TECHNICIAN";

/** GET /stats : indicateurs du tableau de bord (403 pour un TECHNICIAN). */
export function fetchStats(signal?: AbortSignal): Promise<Stats> {
  return request<Stats>("/stats", { signal });
}
