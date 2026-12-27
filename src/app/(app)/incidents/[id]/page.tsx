import type { Metadata } from "next";
import { Suspense } from "react";
import { IncidentDetail } from "./incident-detail";

export const metadata: Metadata = { title: "Fiche incident · CloudGuard" };

// L'id n'est connu qu'à la requête : avec Cache Components, on lit `params` sous <Suspense>
// (cf. docs Next « Dynamic Routes · With Cache Components »). La fiche se charge ensuite
// côté navigateur, avec le cookie de session.
export default function IncidentPage({ params }: PageProps<"/incidents/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Chargement…</p>}>
      {params.then(({ id }) => (
        <IncidentDetail id={id} />
      ))}
    </Suspense>
  );
}
