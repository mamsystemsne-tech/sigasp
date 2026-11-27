import Link from "next/link";
import { SessionFrame } from "@/components/auth/SessionFrame";

export const metadata = { title: "Page introuvable" };

export default function NotFoundPage() {
  return (
    <SessionFrame>
      <div className="mx-auto mt-7 max-w-sm text-center">
        <p className="text-6xl font-extrabold tracking-tight text-violet-700">404</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-800">Page introuvable</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">Cette page n’existe pas ou n’est plus disponible.</p>
        <Link href="/login" className="mt-7 inline-flex min-h-11 items-center justify-center rounded-full bg-violet-700 px-6 py-2 text-sm font-bold text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">Retour à la connexion</Link>
      </div>
    </SessionFrame>
  );
}
