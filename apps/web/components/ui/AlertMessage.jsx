export function AlertMessage({
  title,
  children,
  requestId,
  variant = "error",
}) {
  const role = variant === "error" ? "alert" : "status";

  return (
    <div className={`feedback feedback--${variant}`} role={role} aria-live="polite">
      {title && <strong>{title}</strong>}
      <p>{children}</p>
      {requestId && <small>Référence de support : {requestId}</small>}
    </div>
  );
}
