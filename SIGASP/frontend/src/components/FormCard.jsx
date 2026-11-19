export function FormCard({
  title,
  description,
  children,
  onSubmit,
  submitLabel,
  onCancel,
  isSubmitting = false,
  canSubmit = true,
  className = ""
}) {
  return (
    <section className={`card ${className}`}>
      <div className="mb-5">
        <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
        {description ? <p className="mt-2 text-sm text-slate-500">{description}</p> : null}
      </div>
      {onSubmit ? (
        <form onSubmit={onSubmit} className="space-y-4">
          {children}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {submitLabel ? (
              <button
                type="submit"
                className="btn btn-primary disabled:opacity-50"
                disabled={isSubmitting || !canSubmit}
              >
                {isSubmitting ? "Traitement..." : submitLabel}
              </button>
            ) : null}
            {onCancel ? (
              <button
                type="button"
                className="btn btn-outline"
                onClick={onCancel}
                disabled={isSubmitting}
              >
                Annuler
              </button>
            ) : null}
          </div>
        </form>
      ) : (
        children
      )}
    </section>
  );
}
