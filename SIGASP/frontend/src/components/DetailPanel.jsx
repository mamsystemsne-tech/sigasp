export function DetailPanel({ eyebrow = "Details", title, description, children, onClose }) {
  return (
    <section className="rounded-[28px] bg-white shadow-lg overflow-hidden flex flex-col max-h-[calc(100vh-14rem)]">
      <div className="sticky top-0 z-10 bg-white border-b border-slate-200/80 p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">{eyebrow}</p>
            <h2 className="mt-3 font-display text-2xl font-semibold text-ink">{title}</h2>
            {description ? <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p> : null}
          </div>
          {onClose ? (
            <button
              type="button"
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              onClick={onClose}
            >
              Fermer
            </button>
          ) : null}
        </div>
      </div>
      <div className="overflow-y-auto flex-1 p-6">{children}</div>
    </section>
  );
}
