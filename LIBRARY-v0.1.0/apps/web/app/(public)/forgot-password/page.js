import Link from "next/link";
import { ArrowLeft, MailQuestion } from "lucide-react";
import { SessionFrame } from "@/components/auth/SessionFrame";

export const metadata = { title: "Récupération du compte" };

export default function ForgotPasswordPage() {
  return (
    <SessionFrame>
      <div className="mx-auto mt-7 max-w-sm">
        <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-violet-700">Aide à la connexion</p>
        <h1 className="mt-2 text-center text-2xl font-bold tracking-tight text-slate-800">Mot de passe oublié</h1>
        <p className="mt-3 text-center text-sm leading-6 text-slate-600">La réinitialisation automatique n’est pas activée pour LIBRARY.</p>
        <div role="note" className="mt-6 rounded-lg border border-violet-100 bg-violet-50 p-4 text-sm leading-6 text-violet-950">
          <MailQuestion size={20} aria-hidden="true" className="mb-2 text-violet-700" />
          Contactez l’administrateur de votre bibliothèque pour récupérer l’accès à votre compte. N’envoyez pas votre mot de passe par e-mail.
        </div>
        <Link href="/login" className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-violet-700 px-4 py-2 text-sm font-bold text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
          <ArrowLeft size={16} aria-hidden="true" />
          Retour à la connexion
        </Link>
      </div>
    </SessionFrame>
  );
}
