import {
  PRIORITE_LABELS,
  STATUT_LABELS,
  type Priorite,
  type Statut,
} from "@/lib/api";

const BADGE = "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap";

const PRIORITE_COLORS: Record<Priorite, string> = {
  LOW: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  MEDIUM: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
  HIGH: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  CRITICAL: "bg-red-100 text-red-700 dark:bg-red-600/30 dark:text-red-200",
};

const STATUT_COLORS: Record<Statut, string> = {
  OPEN: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  IN_PROGRESS: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
  RESOLVED: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
};

export function PrioriteBadge({ priorite }: { priorite: Priorite }) {
  return <span className={`${BADGE} ${PRIORITE_COLORS[priorite]}`}>{PRIORITE_LABELS[priorite]}</span>;
}

export function StatutBadge({ statut }: { statut: Statut }) {
  return <span className={`${BADGE} ${STATUT_COLORS[statut]}`}>{STATUT_LABELS[statut]}</span>;
}
