export function StatusBadge({ status }) {
  const tone = { Paid: 'bg-emerald-50 text-emerald-700', Pending: 'bg-amber-50 text-amber-700', Refunded: 'bg-rose-50 text-rose-700', Draft: 'bg-slate-100 text-slate-700' }[status] || 'bg-slate-100 text-slate-700';
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{status}</span>;
}
