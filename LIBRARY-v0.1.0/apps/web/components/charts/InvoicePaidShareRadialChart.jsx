import { summarizeInvoicePaidShare } from "@/lib/charts/invoice-statuses";

export function InvoicePaidShareRadialChart({ summary, variant = "circle" }) {
  if (!summary) return <p className="flex min-h-56 items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500">Source de factures indisponible.</p>;
  const { year, paid, total, percentage } = summarizeInvoicePaidShare(summary);
  if (!total) return <div className="flex min-h-56 items-center justify-center rounded-sm bg-slate-50 px-4 text-center text-sm text-slate-500" role="status">Aucune facture enregistrée cette année.</div>;
  const circumference = variant === "angle" ? 330 : variant === "gauge" || variant === "half" ? 220 : 440;
  const offset = circumference * (1 - percentage / 100);
  return <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-sm bg-slate-50 p-4">
    <div role="img" aria-label={`${percentage}% des factures émises en ${year} ont actuellement le statut payée (${paid} sur ${total})`}>
      <svg viewBox="0 0 200 200" className="size-48" aria-hidden="true">
        {variant === "gradient" && <defs><linearGradient id="invoice-paid-gradient" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stopColor="#7c3aed" /><stop offset="100%" stopColor="#06b6d4" /></linearGradient></defs>}
        {variant === "angle" ? <>
          <path d="M 50.5 149.5 A 70 70 0 1 1 149.5 149.5" pathLength="330" fill="none" stroke="#e2e8f0" strokeWidth="16" strokeLinecap="round" />
          <path d="M 50.5 149.5 A 70 70 0 1 1 149.5 149.5" pathLength="330" fill="none" stroke="#7c3aed" strokeWidth="16" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} />
        </> : variant === "gauge" || variant === "half" ? <>
          {variant === "half" && Array.from({ length: 11 }, (_, index) => {
            const angle = Math.PI - (index * Math.PI / 10);
            const inner = 59;
            const outer = 70;
            return <line key={index} x1={100 + Math.cos(angle) * inner} y1={110 - Math.sin(angle) * inner} x2={100 + Math.cos(angle) * outer} y2={110 - Math.sin(angle) * outer} stroke="#94a3b8" strokeWidth="1.5" />;
          })}
          <path d="M 30 110 A 70 70 0 0 1 170 110" pathLength="220" fill="none" stroke="#e2e8f0" strokeWidth="16" strokeLinecap="round" />
          <path d="M 30 110 A 70 70 0 0 1 170 110" pathLength="220" fill="none" stroke="#7c3aed" strokeWidth="16" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} />
        </> : <>
          <circle cx="100" cy="100" r="70" fill="none" stroke="#e2e8f0" strokeWidth="16" />
          <circle cx="100" cy="100" r="70" fill="none" stroke={variant === "gradient" ? "url(#invoice-paid-gradient)" : "#7c3aed"} strokeWidth="16" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} transform="rotate(-90 100 100)" />
        </>}
        <text x="100" y="96" textAnchor="middle" className="fill-slate-800 text-3xl font-semibold">{percentage}%</text>
        <text x="100" y="119" textAnchor="middle" className="fill-slate-500 text-[10px]">statut payé</text>
      </svg>
    </div>
    <p className="text-center text-xs text-slate-500">{paid} facture(s) payée(s) sur {total} facture(s) émises en {year}</p>
    <table className="sr-only"><caption>Part des factures au statut payé en {year}</caption><thead><tr><th scope="col">Factures payées</th><th scope="col">Total</th><th scope="col">Pourcentage</th></tr></thead><tbody><tr><td>{paid}</td><td>{total}</td><td>{percentage}%</td></tr></tbody></table>
  </div>;
}
