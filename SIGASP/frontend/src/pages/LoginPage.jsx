import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { http } from "../services/httpClient";
import { getApiErrorMessage } from "../services/errors";
import { pushNotification } from "../store/notificationStore";
import { useAuthStore } from "../store/authStore";
import AppLayout from "../layouts/AppLayout";
import { FormCard } from "../components/FormCard";
import { Panel } from "../components/Panel";

export function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const [form, setForm] = useState({ email: "admin@sigasp.local", password: "Admin123!" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const data = await http.post("/auth/login", form);
      setSession(data);
      pushNotification({
        type: "success",
        title: "Connexion réussie",
        message: `Bienvenue ${data.user?.fullName || "dans SIGASP"}.`
      });
      navigate("/");
    } catch (requestError) {
      pushNotification({
        type: "error",
        title: "Connexion impossible",
        message: getApiErrorMessage(requestError, "Connexion impossible")
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AppLayout title="Connexion à SIGASP" description="Accédez à votre espace sécurisé pour gérer les achats, les stocks et les paiements depuis une console centralisée.">
      <div className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900">
        <div className="mx-auto max-w-5xl space-y-8">
          <div className="grid gap-8 lg:grid-cols-[1.3fr_0.95fr]">
          <section className="rounded-[32px] bg-ink p-10 text-white shadow-[0_30px_90px_-60px_rgba(15,23,42,0.4)] lg:p-12">
            <p className="text-sm uppercase tracking-[0.3em] text-slate-400">SIGASP ERP</p>
            <h2 className="mt-6 max-w-xl font-display text-5xl font-semibold leading-tight">
              Gérez le stock, les achats et les paiements depuis un seul espace.
            </h2>
            <p className="mt-6 max-w-xl text-sm leading-7 text-slate-300">
              Interface moderne, sécurisée et optimisée pour les équipes qui travaillent en mode connecté ou hors ligne.
            </p>
            <div className="mt-10 space-y-4 rounded-[28px] border border-white/10 bg-white/5 p-5 text-sm text-slate-200">
              <p className="font-semibold">Pourquoi SIGASP ?</p>
              <ul className="space-y-2 text-slate-300">
                <li>• Accès centralisé aux stocks, achats et paiements</li>
                <li>• Interface claire et réactive pour une prise de décision plus rapide</li>
                <li>• Sessions sécurisées avec gestion des tokens et renouvellement automatique</li>
              </ul>
            </div>
          </section>

          <div className="space-y-6">
            <FormCard
              title="Connexion"
              description="Entrez vos identifiants pour accéder à vos modules métier et à vos rapports."
            >
              <div className="space-y-8">
                <div className="flex items-center gap-3 rounded-full bg-slate-100 px-4 py-3 shadow-sm shadow-slate-200/50">
                  <div className="h-3 w-3 rounded-full bg-emerald-500" />
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Bienvenue</p>
                    <p className="text-sm font-semibold text-slate-900">Connectez-vous à votre espace SIGASP</p>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <label className="block text-sm font-medium text-slate-700">
                    Email
                    <input
                      className="mt-3 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/10"
                      value={form.email}
                      onChange={(event) => setForm({ ...form, email: event.target.value })}
                      placeholder="admin@sigasp.local"
                      disabled={isSubmitting}
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Mot de passe
                    <input
                      className="mt-3 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/10"
                      type="password"
                      value={form.password}
                      onChange={(event) => setForm({ ...form, password: event.target.value })}
                      placeholder="Mot de passe"
                      disabled={isSubmitting}
                    />
                  </label>

                  <button
                    className="w-full rounded-full bg-ink px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Connexion..." : "Se connecter"}
                  </button>
                </form>
              </div>
            </FormCard>

            <Panel title="Besoin d’aide ?" description="Contactez votre administrateur si vous ne pouvez pas vous connecter ou si votre mot de passe est expiré." className="text-slate-600 shadow-sm" />
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
  );
}
