const columns = [
  { id: "review", title: "Review", tone: "border-violet-200 bg-violet-50 text-violet-900" },
  { id: "feedback", title: "Feedback", tone: "border-sky-200 bg-sky-50 text-sky-900" },
  { id: "todo", title: "To Do", tone: "border-amber-200 bg-amber-50 text-amber-900" },
  { id: "review-secondary", title: "Review", tone: "border-violet-200 bg-violet-50 text-violet-900" },
];

export function BoardPage() {
  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">UI Kit</p>
        <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Board</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Structure du tableau Gull. Les cartes de démonstration sont masquées tant qu’aucune source de données n’est connectée.</p>
      </header>
      <section aria-label="Colonnes du tableau" className="grid gap-4 xl:grid-cols-4">
        {columns.map((column) => (
          <section key={column.id} aria-labelledby={`board-${column.id}`} className="min-h-64 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className={`flex items-center justify-between rounded-lg border px-3 py-2 ${column.tone}`}>
              <h2 id={`board-${column.id}`} className="text-sm font-bold">{column.title}</h2>
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold" aria-label="0 élément">0</span>
            </div>
            <p className="mt-3 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-8 text-center text-sm text-slate-500">Aucun élément disponible</p>
          </section>
        ))}
      </section>
      <p className="text-xs leading-5 text-slate-400">Le déplacement entre colonnes sera activé quand les enregistrements et les règles de statut seront définis.</p>
    </div>
  );
}
