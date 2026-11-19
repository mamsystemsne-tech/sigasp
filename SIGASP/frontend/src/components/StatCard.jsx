export function StatCard({ label, value, accent = "bg-ink" }) {
  return (
    <div className="card">
      <div className={`mb-4 h-2 w-20 rounded-full ${accent}`} />
      <p className="text-sm uppercase tracking-[0.2em] text-slate-500">{label}</p>
      <p className="mt-3 font-display text-4xl font-semibold text-ink">{value}</p>
    </div>
  );
}
