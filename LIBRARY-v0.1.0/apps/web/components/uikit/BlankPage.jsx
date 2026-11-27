export function BlankPage() {
  return (
    <main className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">UI Kit</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Blank page</h1>
        </div>
      </header>

      <section className="min-h-[320px] rounded-xl border border-dashed border-slate-200 bg-slate-50/80" aria-label="Blank page area" />
    </main>
  );
}
