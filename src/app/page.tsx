import { ApiStatus } from "@/components/api-status";
import { SessionCard } from "@/components/session-card";

export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex w-full max-w-2xl flex-col gap-8 bg-white px-16 py-24 dark:bg-black">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
            CloudGuard
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            Suivi des incidents des services cloud.
          </p>
        </header>
        <SessionCard />
        <ApiStatus />
      </main>
    </div>
  );
}
