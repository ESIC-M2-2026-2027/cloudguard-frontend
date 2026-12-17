import type { Metadata } from "next";
import { IncidentForm } from "./incident-form";

export const metadata: Metadata = { title: "Déclarer un incident · CloudGuard" };

export default function NouvelIncidentPage() {
  return <IncidentForm />;
}
