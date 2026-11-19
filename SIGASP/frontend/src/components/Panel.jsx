export function Panel({ title, description, actions, className = "", children }) {
  return (
    <section className={`card ${className}`}>
      {(title || description || actions) && (
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            {title ? <h3 className="font-display text-xl font-semibold text-ink">{title}</h3> : null}
            {description ? <p className="mt-2 text-sm text-slate-500">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
        </div>
      )}
      {children}
    </section>
  );
}
