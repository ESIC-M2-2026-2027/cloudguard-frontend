"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense } from "react";
import { ApiStatus } from "@/components/api-status";
import { useSession } from "@/components/session-provider";
import { logout, peutDeclarer, peutVoirStats, ROLE_LABELS } from "@/lib/api";

const LINKS = [
  { href: "/incidents", label: "Incidents" },
  { href: "/incidents/nouveau", label: "Déclarer un incident" },
  { href: "/tableau-de-bord", label: "Tableau de bord" },
];

/** En-tête des pages connectées : navigation, utilisateur, état de l'API, déconnexion. */
export function AppHeader() {
  const { profil } = useSession();
  const router = useRouter();
  // Matrice des droits : le superviseur ne déclare pas d'incident, le technicien ne
  // consulte pas les indicateurs. Liens masqués (l'API refuse de toute façon).
  const links = LINKS.filter(({ href }) => {
    if (!profil) return true;
    if (href === "/incidents/nouveau") return peutDeclarer(profil.role);
    if (href === "/tableau-de-bord") return peutVoirStats(profil.role);
    return true;
  });

  const onLogout = async () => {
    await logout().catch(() => {});
    router.replace("/login");
  };

  return (
    <header className="border-b border-black/[.08] bg-white dark:border-white/[.145] dark:bg-black">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-6 py-4">
        <Link href="/incidents" className="text-lg font-semibold tracking-tight">
          CloudGuard
        </Link>

        {/* Sur /incidents/[id], l'URL n'est connue qu'à la requête : usePathname() doit être
            sous <Suspense> (Cache Components). Repli : les mêmes liens, sans l'état actif. */}
        <Suspense fallback={<NavLinks links={links} pathname={null} />}>
          <ActiveNavLinks links={links} />
        </Suspense>

        <div className="ml-auto flex items-center gap-4 text-sm">
          <ApiStatus />
          {profil && (
            <span className="text-right leading-tight">
              <span className="block font-medium">
                {profil.prenom} {profil.nom}
              </span>
              <span className="block text-xs text-zinc-500">{ROLE_LABELS[profil.role]}</span>
            </span>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="rounded-full border border-black/[.15] px-3 py-1.5 font-medium transition-colors hover:bg-black/[.04] dark:border-white/[.2] dark:hover:bg-white/[.06]"
          >
            Se déconnecter
          </button>
        </div>
      </div>
    </header>
  );
}

type NavLink = (typeof LINKS)[number];

function ActiveNavLinks({ links }: { links: NavLink[] }) {
  return <NavLinks links={links} pathname={usePathname()} />;
}

function NavLinks({ links, pathname }: { links: NavLink[]; pathname: string | null }) {
  return (
    <nav className="flex gap-1 text-sm">
      {links.map(({ href, label }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-3 py-1.5 font-medium transition-colors ${
              active
                ? "bg-foreground text-background"
                : "text-zinc-600 hover:bg-black/[.04] dark:text-zinc-400 dark:hover:bg-white/[.06]"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
