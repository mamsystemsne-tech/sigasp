import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { SessionFrame } from "@/components/auth/SessionFrame";

export const metadata = { title: "Connexion" };

const messages = {
  "invalid-credentials": "Adresse e-mail ou mot de passe incorrect.",
  "too-many-attempts": "Trop de tentatives de connexion. Réessayez dans 15 minutes.",
  unauthenticated: "Connectez-vous pour accéder à cet espace.",
  "signed-out": "Vous êtes déconnecté.",
};

export default async function LoginPage({ searchParams }) {
  const { reason } = await searchParams;
  const message = Object.prototype.hasOwnProperty.call(messages, reason) ? messages[reason] : null;

  return (
    <SessionFrame>
      <div className="mx-auto mt-7 max-w-sm">
        <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-violet-700">Bienvenue</p>
        <h1 className="mt-2 text-center text-2xl font-bold tracking-tight text-slate-800">Connexion à LIBRARY</h1>
        <p className="mt-2 text-center text-sm leading-6 text-slate-600">Connectez-vous avec le compte qui vous a été attribué.</p>

        {message && <p role="status" aria-live="polite" className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{message}</p>}

        <form action="/api/auth/login" method="post" className="mt-7 grid gap-4">
          <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
            Adresse e-mail
            <input
              name="email"
              type="email"
              autoComplete="username"
              required
              maxLength={254}
              className="min-h-11 rounded-full border border-slate-300 px-4 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
            Mot de passe
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              maxLength={256}
              className="min-h-11 rounded-full border border-slate-300 px-4 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
            />
          </label>
          <div className="flex justify-end">
            <Link href="/forgot-password" className="text-sm font-medium text-violet-700 underline-offset-4 hover:underline">Mot de passe oublié ?</Link>
          </div>
          <button type="submit" className="mt-1 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-violet-700 px-4 py-2 text-sm font-bold text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
            <LockKeyhole size={16} aria-hidden="true" />
            Se connecter
          </button>
        </form>

        <p className="mt-6 border-t border-slate-100 pt-5 text-center text-xs leading-5 text-slate-500">Les comptes sont créés et gérés par un administrateur. Aucune inscription publique n’est disponible.</p>
      </div>
    </SessionFrame>
  );
}
