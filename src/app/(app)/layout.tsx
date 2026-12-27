import type { ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import { SessionProvider } from "@/components/session-provider";

// Pages réservées aux utilisateurs connectés : la session est vérifiée une fois ici.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <div className="flex flex-1 flex-col bg-zinc-50 font-sans dark:bg-zinc-950">
        <AppHeader />
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-6 py-8">
          {children}
        </main>
      </div>
    </SessionProvider>
  );
}
