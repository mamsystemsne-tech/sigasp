import { Sparkles } from "lucide-react";

const badgeVariants = [
  { id: "primary", label: "Principale", className: "border-violet-700 bg-violet-700 text-white", outlineClass: "border-violet-700 text-violet-700" },
  { id: "secondary", label: "Secondaire", className: "border-slate-600 bg-slate-600 text-white", outlineClass: "border-slate-600 text-slate-700" },
  { id: "success", label: "Succès", className: "border-emerald-700 bg-emerald-700 text-white", outlineClass: "border-emerald-700 text-emerald-700" },
  { id: "danger", label: "Danger", className: "border-rose-700 bg-rose-700 text-white", outlineClass: "border-rose-700 text-rose-700" },
  { id: "warning", label: "Avertissement", className: "border-amber-400 bg-amber-400 text-slate-900", outlineClass: "border-amber-500 text-amber-700" },
  { id: "info", label: "Information", className: "border-cyan-600 bg-cyan-600 text-white", outlineClass: "border-cyan-600 text-cyan-700" },
  { id: "light", label: "Clair", className: "border-slate-100 bg-slate-100 text-slate-800", outlineClass: "border-slate-300 text-slate-700" },
  { id: "dark", label: "Sombre", className: "border-slate-950 bg-slate-950 text-white", outlineClass: "border-slate-950 text-slate-900" },
];

function BadgeCard({ title, children, id }) {
  return (
    <section id={id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
      <h2 className="text-base font-semibold text-slate-700">{title}</h2>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {children}
      </div>
    </section>
  );
}

export function BadgesPage() {
  const filledClass = "inline-flex min-h-7 items-center border px-2.5 py-1 text-xs font-semibold";

  return (
    <main className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Kit d’interface</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Badges</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <Sparkles size={14} aria-hidden="true" />
          Indicateurs d’état
        </span>
      </header>

      <BadgeCard title="Badges contour">
        {badgeVariants.filter(({ id }) => id !== "light").map((badge) => (
          <span key={badge.id} className={`${filledClass} rounded-full border-2 bg-transparent px-3 py-1.5 ${badge.outlineClass}`}>
            {badge.label}
          </span>
        ))}
      </BadgeCard>

      <BadgeCard title="Badges classiques">
        {badgeVariants.map((badge) => (
          <span key={badge.id} className={`${filledClass} rounded-sm ${badge.className}`}>
            {badge.label}
          </span>
        ))}
      </BadgeCard>

      <BadgeCard title="Badges arrondis">
        {badgeVariants.map((badge) => (
          <span key={badge.id} className={`${filledClass} rounded-full ${badge.className}`}>
            {badge.label}
          </span>
        ))}
      </BadgeCard>

      <BadgeCard title="Badges arrondis avec espacement">
        {badgeVariants.map((badge) => (
          <span key={badge.id} className={`${filledClass} rounded-full px-4 py-2 ${badge.className}`}>
            {badge.label}
          </span>
        ))}
      </BadgeCard>

      <BadgeCard title="Badges avec lien" id="badge-link-examples">
        <p className="basis-full text-sm leading-6 text-slate-500">
          Ces exemples utilisent une ancre locale vers cette section, sans lien factice vers une action métier.
        </p>
        {badgeVariants.map((badge) => (
          <a
            key={badge.id}
            href="#badge-link-examples"
            className={`${filledClass} rounded-sm no-underline transition hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 ${badge.className}`}
          >
            {badge.label}
          </a>
        ))}
      </BadgeCard>
    </main>
  );
}
