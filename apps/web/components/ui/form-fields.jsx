function fieldDescriptionIds(id, hint, error) {
  return [
    hint ? `${id}-hint` : null,
    error ? `${id}-error` : null,
  ].filter(Boolean).join(" ") || undefined;
}

function FieldLabel({ id, label, required }) {
  return (
    <span className="field-label">
      {label}
      {required && <span className="field-required" aria-hidden="true">Obligatoire</span>}
    </span>
  );
}

export function TextField({
  id,
  label,
  hint,
  error,
  required = false,
  ...props
}) {
  const describedBy = fieldDescriptionIds(id, hint, error);

  return (
    <label className="field" htmlFor={id}>
      <FieldLabel id={id} label={label} required={required} />
      {hint && <span className="field-hint" id={`${id}-hint`}>{hint}</span>}
      <input
        id={id}
        aria-describedby={describedBy}
        aria-invalid={Boolean(error)}
        required={required}
        {...props}
      />
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </label>
  );
}

export function TextAreaField({
  id,
  label,
  hint,
  error,
  required = false,
  ...props
}) {
  const describedBy = fieldDescriptionIds(id, hint, error);

  return (
    <label className="field" htmlFor={id}>
      <FieldLabel id={id} label={label} required={required} />
      {hint && <span className="field-hint" id={`${id}-hint`}>{hint}</span>}
      <textarea
        id={id}
        aria-describedby={describedBy}
        aria-invalid={Boolean(error)}
        required={required}
        {...props}
      />
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </label>
  );
}

export function SelectField({
  id,
  label,
  hint,
  error,
  required = false,
  children,
  ...props
}) {
  const describedBy = fieldDescriptionIds(id, hint, error);

  return (
    <label className="field" htmlFor={id}>
      <FieldLabel id={id} label={label} required={required} />
      {hint && <span className="field-hint" id={`${id}-hint`}>{hint}</span>}
      <select
        id={id}
        aria-describedby={describedBy}
        aria-invalid={Boolean(error)}
        required={required}
        {...props}
      >
        {children}
      </select>
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </label>
  );
}
