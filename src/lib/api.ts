// URL de l'API vue par le navigateur (inlinée au build : variable NEXT_PUBLIC_*).
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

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
