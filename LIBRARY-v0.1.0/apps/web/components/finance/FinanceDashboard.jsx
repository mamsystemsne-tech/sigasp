import { ArrowDownToLine, ArrowUpFromLine, Landmark, Wallet } from "lucide-react";

const overviewMetrics = [
  { label: "Trésorerie", icon: Wallet },
  { label: "Créances clients", icon: ArrowDownToLine },
  { label: "Dettes fournisseurs", icon: ArrowUpFromLine },
  { label: "Capitaux propres", icon: Landmark },
];

const balanceRows = [
  { account: "Actif immobilisé", group: "Actif" },
  { account: "Stocks", group: "Actif" },
  { account: "Trésorerie", group: "Actif" },
  { account: "Dettes fournisseurs", group: "Passif" },
  { account: "Emprunts", group: "Passif" },
  { account: "Capitaux propres", group: "Passif" },
];

const incomeRows = [
  "Chiffre d’affaires",
  "Charges de structure",
  "Résultat d’exploitation",
  "Résultat net",
];

function Panel({ title, children }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
      <header className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-[15px] font-semibold text-slate-700">{title}</h2>
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

const usdFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });
const formatUsd = (cents) => usdFormatter.format(Number(cents) / 100);

export function FinanceDashboard({ summary }) {
  return (
    <main className="min-w-0 space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">Finance / Comptabilité</p>
          <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">SYSCOHADA révisé</h1>
          <p className="mt-1 text-sm text-slate-500">Suivi de trésorerie, bilan et compte de résultat</p>
        </div>
        <span className="w-fit rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          Source comptable non connectée
        </span>
      </header>

      <aside className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">Invoice records only provide limited billed revenue and pending receivables. No accounting ledger is configured for cash, payables, expenses or net income; Gull demo amounts are not shown as real data.</aside>

      {summary && <section aria-label="DonnÃ©es issues des factures" className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-md border border-slate-200 bg-white p-5"><h2 className="text-sm text-slate-500">CrÃ©ances clients · factures pending</h2><p className="mt-2 text-2xl font-semibold text-slate-700">{formatUsd(summary.receivablesCents)}</p><p className="mt-1 text-xs text-slate-400">{summary.receivablesCount} facture(s); n’inclut pas les brouillons.</p></article>
        <article className="rounded-md border border-slate-200 bg-white p-5"><h2 className="text-sm text-slate-500">Chiffre d’affaires facturÃ© · factures paid</h2><p className="mt-2 text-2xl font-semibold text-slate-700">{formatUsd(summary.paidRevenueCents)}</p><p className="mt-1 text-xs text-slate-400">{summary.paidCount} facture(s); date de rÃ¨glement indisponible.</p></article>
      </section>}

      <section aria-label="Indicateurs financiers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {overviewMetrics.map(({ label, icon: Icon }) => (
          <article key={label} className="flex min-h-28 items-center gap-4 rounded-md border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet-700">
              <Icon size={22} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-1 text-xl font-semibold text-slate-700">—</p>
              <p className="mt-1 text-[11px] text-slate-400">Donnée indisponible</p>
            </div>
          </article>
        ))}
      </section>

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <Panel title="Bilan synthétique">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <th scope="col" className="px-3 py-3 font-semibold">Compte</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Montant</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Nature</th>
                </tr>
              </thead>
              <tbody>
                {balanceRows.map(({ account, group }) => (
                  <tr key={account} className="border-t border-slate-100">
                    <th scope="row" className="px-3 py-3 font-medium text-slate-700">{account}</th>
                    <td className="px-3 py-3 text-slate-400">—</td>
                    <td className="px-3 py-3 text-slate-500">{group}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Compte de résultat">
          <dl className="divide-y divide-slate-100">
            {incomeRows.map((label) => (
              <div key={label} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <dt className="text-sm text-slate-600">{label}</dt>
                <dd className="shrink-0 text-sm font-semibold text-slate-400">—</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </main>
  );
}
