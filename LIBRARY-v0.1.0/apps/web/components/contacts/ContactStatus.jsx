const labels = { online: "En ligne", offline: "Hors ligne", away: "Absent" };
const colors = {
  online: "bg-emerald-100 text-emerald-800",
  offline: "bg-slate-100 text-slate-700",
  away: "bg-amber-100 text-amber-800",
};

export function ContactStatus({ status }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${colors[status] ?? colors.offline}`}>{labels[status] ?? "Hors ligne"}</span>;
}
