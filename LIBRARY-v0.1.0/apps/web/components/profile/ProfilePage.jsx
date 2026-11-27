import { Camera, CheckCircle2, ShieldCheck, UserRound } from "lucide-react";
import { ProfileTabs } from "@/components/profile/ProfileTabs";

export function ProfilePage({ user }) {
  const initials = (user?.name ?? "User")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "U";

  const details = [
    { label: "Nom complet", value: user?.name ?? "Utilisateur non identifié" },
    { label: "Adresse e-mail", value: user?.email ?? "Aucune adresse enregistrée" },
    { label: "Rôle", value: user?.role ?? "Utilisateur" },
    { label: "Session", value: "Authentification serveur validée" },
  ];

  const checks = [
    "Session active et surveillée côté serveur",
    "Accès protégé par cookies HttpOnly",
    "Aucune donnée de profil externe branchée",
  ];

  return (
    <main className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Profil</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Compte utilisateur</h1>
        </div>
        <div className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <ShieldCheck size={14} />
          Session serveur vérifiée
        </div>
      </header>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <div className="h-28 bg-gradient-to-r from-violet-500 via-violet-400 to-indigo-500" aria-hidden="true" />
        <div className="px-5 pb-5 sm:px-7">
          <div className="-mt-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex size-20 items-center justify-center rounded-full border-4 border-white bg-violet-100 text-2xl font-semibold text-violet-700 shadow-sm">
                {initials}
              </div>
              <div>
                <p className="text-2xl font-semibold text-slate-800">{user?.name ?? "Utilisateur"}</p>
                <p className="mt-1 text-sm text-slate-500">{user?.role ?? "Rôle non renseigné"}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" disabled className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-400 cursor-not-allowed">
                <Camera size={16} />
                Modifier le profil
              </button>
              <button type="button" disabled className="inline-flex items-center gap-2 rounded-md bg-violet-600 px-3 py-2 text-sm font-medium text-white opacity-90 cursor-not-allowed">
                <CheckCircle2 size={16} />
                Sécurité validée
              </button>
            </div>
          </div>
        </div>
      </section>

      <ProfileTabs user={user} />

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <UserRound size={18} className="text-violet-600" />
            <h2 className="text-base font-semibold text-slate-700">Informations du compte</h2>
          </div>

          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {details.map(({ label, value }) => (
              <div key={label} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">{label}</dt>
                <dd className="mt-2 text-sm font-medium text-slate-700">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <ShieldCheck size={18} className="text-violet-600" />
            <h2 className="text-base font-semibold text-slate-700">Sécurité</h2>
          </div>

          <ul className="mt-4 space-y-3">
            {checks.map((item) => (
              <li key={item} className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                <CheckCircle2 size={16} className="mt-0.5 text-emerald-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>

    </main>
  );
}
