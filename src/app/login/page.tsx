"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError, fetchMe, login } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Déjà connecté : pas besoin de se reconnecter.
  useEffect(() => {
    const controller = new AbortController();
    fetchMe(controller.signal)
      .then((profil) => {
        if (profil) router.replace("/incidents");
      })
      .catch(() => {});
    return () => controller.abort();
  }, [router]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await login(email, password);
      router.replace("/incidents");
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e.message
          : "Impossible de joindre l'API. Réessayez plus tard.",
      );
      setPending(false);
    }
  };

  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex w-full max-w-md flex-col gap-8 bg-white px-12 py-16 dark:bg-black">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
            CloudGuard
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">Connectez-vous pour continuer.</p>
        </header>

        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Email
            <input
              type="email"
              name="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-black/[.15] px-3 py-2 font-normal dark:border-white/[.2] dark:bg-zinc-900"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Mot de passe
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-lg border border-black/[.15] px-3 py-2 font-normal dark:border-white/[.2] dark:bg-zinc-900"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-lg bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending || email === "" || password === ""}
            className="mt-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-80 disabled:opacity-50"
          >
            {pending ? "Connexion…" : "Se connecter"}
          </button>
        </form>
      </main>
    </div>
  );
}
