import { Download, Search, TableProperties } from "lucide-react";

export function DataTablesPage() {
  return (
    <main className="min-w-0 space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Tables</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Data tables</h1>
        </div>
        <div className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <TableProperties size={14} />
          Référence Gull HTML
        </div>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex w-full max-w-sm items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500">
            <Search size={16} className="text-slate-400" />
            <input
              disabled
              placeholder="Source de données non connectée"
              aria-label="Rechercher dans le tableau"
              className="w-full border-0 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
            />
          </label>

          <button
            type="button"
            disabled
            title="Export indisponible sans source de données."
            className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-400"
          >
            <Download size={16} />
            Export indisponible
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                <th scope="col" className="px-3 py-3">Order</th>
                <th scope="col" className="px-3 py-3">Product</th>
                <th scope="col" className="px-3 py-3">Customer</th>
                <th scope="col" className="px-3 py-3">Amount</th>
                <th scope="col" className="px-3 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={5} className="px-3 py-14 text-center">
                  <TableProperties size={25} className="mx-auto text-slate-300" aria-hidden="true" />
                  <p className="mt-3 text-sm font-medium text-slate-600">Aucune donnée à afficher</p>
                  <p className="mt-1 text-xs text-slate-400">Connectez une source métier pour afficher les commandes.</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
