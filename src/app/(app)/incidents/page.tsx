import type { Metadata } from "next";
import { Suspense } from "react";
import { IncidentsList } from "./incidents-list";

export const metadata: Metadata = { title: "Incidents · CloudGuard" };

export default function IncidentsPage() {
  return (
    // IncidentsList lit les filtres dans l'URL (useSearchParams) : rendu côté navigateur.
    <Suspense fallback={<p className="text-sm text-zinc-500">Chargement…</p>}>
      <IncidentsList />
    </Suspense>
  );
}
