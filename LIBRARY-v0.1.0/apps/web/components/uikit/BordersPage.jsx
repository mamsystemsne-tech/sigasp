const sides = [
  { name: "All sides", className: "border" },
  { name: "Top", className: "border-t" },
  { name: "Right", className: "border-r" },
  { name: "Bottom", className: "border-b" },
  { name: "Left", className: "border-l" },
];

const borderColors = [
  ["Primary", "border-violet-500"],
  ["Secondary", "border-slate-500"],
  ["Success", "border-green-600"],
  ["Danger", "border-red-600"],
  ["Warning", "border-amber-500"],
  ["Info", "border-sky-500"],
  ["Light", "border-slate-200"],
  ["Dark", "border-slate-900"],
  ["White", "border-white"],
];

const radii = [
  ["All corners", "rounded"],
  ["Top corners", "rounded-t"],
  ["Right corners", "rounded-r"],
  ["Bottom corners", "rounded-b"],
  ["Left corners", "rounded-l"],
  ["Circle", "rounded-full"],
  ["Square", "rounded-none"],
];

export function BordersPage() {
  return (
    <main className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">UI Kit</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Bootstrap utilities / borders</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          Border and radius samples
        </span>
      </header>

      <div className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">Border</h2>
          <div className="flex flex-wrap gap-4" role="list">
            {sides.map(({ name, className }) => (
              <div key={name} role="listitem" className="flex min-w-24 flex-col items-center gap-2 text-center text-xs text-slate-500">
                <span aria-hidden="true" className={`h-14 w-14 border border-slate-300 bg-slate-50 ${className}`} />
                <span>{name}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">Border color</h2>
          <div className="flex flex-wrap gap-4" role="list">
            {borderColors.map(([name, color]) => (
              <div key={name} role="listitem" className="flex min-w-20 flex-col items-center gap-2 text-center text-xs text-slate-500">
                <span aria-hidden="true" className={`h-14 w-14 border-2 bg-slate-50 ${color}`} />
                <span>{name}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">Border radius</h2>
          <div className="flex flex-wrap gap-4" role="list">
            {radii.map(([name, shape]) => (
              <div key={name} role="listitem" className="flex min-w-20 flex-col items-center gap-2 text-center text-xs text-slate-500">
                <span aria-hidden="true" className={`h-14 w-14 border border-slate-300 bg-slate-50 ${shape}`} />
                <span>{name}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
