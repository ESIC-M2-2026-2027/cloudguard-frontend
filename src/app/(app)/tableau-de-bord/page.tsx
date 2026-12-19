import type { Metadata } from "next";
import { TableauDeBord } from "./tableau-de-bord";

export const metadata: Metadata = { title: "Tableau de bord · CloudGuard" };

export default function TableauDeBordPage() {
  return <TableauDeBord />;
}
