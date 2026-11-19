import { Card } from '@/components/ui/Card';

const metrics = [
  { label: 'Trésorerie', value: '1 284 500 FCFA', tone: 'text-emerald-600' },
  { label: 'Clients', value: '962 300 FCFA', tone: 'text-sky-600' },
  { label: 'Fournisseurs', value: '734 800 FCFA', tone: 'text-amber-600' },
  { label: 'Capitaux propres', value: '2 318 600 FCFA', tone: 'text-violet-600' },
];

const balance = [
  { account: 'Actif immobilisé', value: '4 280 000', group: 'Actif' },
  { account: 'Stocks', value: '860 000', group: 'Actif' },
  { account: 'Trésorerie', value: '1 284 500', group: 'Actif' },
  { account: 'Dettes fournisseurs', value: '1 190 000', group: 'Passif' },
  { account: 'Emprunts', value: '640 000', group: 'Passif' },
  { account: 'Capitaux propres', value: '2 318 600', group: 'Passif' },
];

const results = [
  { label: 'Chiffre d’affaires', value: '3 820 000 FCFA' },
  { label: 'Charges de structure', value: '2 450 000 FCFA' },
  { label: 'EBIT', value: '1 370 000 FCFA' },
  { label: 'Résultat net', value: '890 000 FCFA' },
];

export function FinanceDashboard() {
  return (
    <div className="space-y-6">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">SYSCOHADA révisé</h1>
          <p className="mt-1 text-sm text-slate-500">Tableau de bord de finance et comptabilité</p>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <Card key={metric.label}>
            <div className="text-sm text-slate-500">{metric.label}</div>
            <div className={`mt-3 text-2xl font-bold ${metric.tone}`}>{metric.value}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Bilan synthétique">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-3 font-medium">Compte</th>
                  <th className="px-3 py-3 font-medium">Montant</th>
                  <th className="px-3 py-3 font-medium">Nature</th>
                </tr>
              </thead>
              <tbody>
                {balance.map((row) => (
                  <tr key={row.account} className="border-t border-slate-100">
                    <td className="px-3 py-3 text-slate-700">{row.account}</td>
                    <td className="px-3 py-3 text-slate-800">{row.value} FCFA</td>
                    <td className="px-3 py-3 text-slate-500">{row.group}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Compte de résultat">
          <div className="space-y-4">
            {results.map((row) => (
              <div key={row.label} className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                <span className="text-slate-600">{row.label}</span>
                <strong className="text-slate-800">{row.value}</strong>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
