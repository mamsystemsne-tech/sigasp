export function Card({ title, action, children, className = '' }) {
  return <section className={`gull-card ${className}`}>
    {(title || action) && <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="text-base font-semibold text-slate-800">{title}</h2>{action}</div>}
    <div className="p-5">{children}</div>
  </section>;
}
