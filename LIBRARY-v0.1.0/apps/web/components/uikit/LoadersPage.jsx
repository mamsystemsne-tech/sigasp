const colors = [
  { id: "primary", label: "Primaire" },
  { id: "secondary", label: "Secondaire" },
  { id: "warning", label: "Avertissement" },
  { id: "danger", label: "Danger" },
  { id: "success", label: "Succès" },
  { id: "info", label: "Information" },
  { id: "light", label: "Clair" },
  { id: "dark", label: "Sombre" },
];

const loaderFamilies = [
  { id: "glow", title: "Spinner lumineux", shape: "glow" },
  { id: "ring", title: "Anneau rotatif", shape: "single" },
  { id: "orbit", title: "Bulles en orbite", shape: "orbit" },
  { id: "dots", title: "Bulles horizontales", shape: "dots" },
];

function LoaderShape({ shape, color }) {
  if (shape === "orbit") {
    return <span className={`gull-loader gull-loader-orbit gull-loader-${color}`} aria-hidden="true" />;
  }

  if (shape === "dots") {
    return (
      <span className={`gull-loader gull-loader-dots gull-loader-${color}`} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    );
  }

  const familyClass = shape === "glow" ? "gull-loader-glow" : "gull-loader-ring";
  return <span className={`gull-loader ${familyClass} gull-loader-${color}`} aria-hidden="true" />;
}

export function LoadersPage() {
  return (
    <main className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Kit d’interface</p>
        <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Indicateurs de chargement</h1>
      </header>

      <p className="text-sm leading-6 text-slate-600">
        Exemples visuels uniquement ; aucune tâche de l’application n’est en cours de chargement.
      </p>

      <div className="space-y-5">
        {loaderFamilies.map(({ id, title, shape }) => (
          <section key={id} aria-labelledby={`loader-${id}-title`} className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
            <h2 id={`loader-${id}-title`} className="mb-5 text-base font-semibold text-slate-700">{title}</h2>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-8">
              {colors.map(({ id: color, label }) => (
                <li key={color} className="flex min-h-20 flex-col items-center justify-center gap-3 rounded-md border border-slate-100 p-3">
                  <span className="sr-only">{label} {title}</span>
                  <span className="flex h-16 w-16 items-center justify-center">
                    <LoaderShape shape={shape} color={color} />
                  </span>
                  <span className="text-xs text-slate-500">{label}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
