export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  tone = "danger",
  onConfirm,
  onCancel,
  isPending = false
}) {
  if (!open) {
    return null;
  }

  const confirmClassName =
    tone === "danger"
      ? "btn btn-danger"
      : "btn btn-primary";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 px-4 py-6">
      <div className="w-full max-w-lg card">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">
          Confirmation
        </p>
        <h2 className="mt-3 font-display text-2xl font-semibold text-ink">{title}</h2>
        {description ? <p className="mt-3 text-sm leading-6 text-slate-500">{description}</p> : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            className={`${confirmClassName} disabled:opacity-60`}
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? "Traitement..." : confirmLabel}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onCancel}
            disabled={isPending}
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
