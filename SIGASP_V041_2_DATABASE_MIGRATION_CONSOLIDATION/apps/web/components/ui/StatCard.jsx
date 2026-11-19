export function StatCard({ label, value, delta, icon }) {
  return (
    <div className="gull-card p-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-sm text-gray-500">{label}</div>
          <div className="mt-2 text-2xl font-bold">{value}</div>
          {delta && <div className={`mt-2 text-xs font-medium ${String(delta).startsWith("-") ? "text-red-600" : "text-emerald-600"}`}>{delta}</div>}
        </div>
        <div className="grid size-11 place-items-center rounded-xl bg-purple-50 text-[#663399]">{icon}</div>
      </div>
    </div>
  );
}
