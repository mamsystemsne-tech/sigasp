const variants = {
  success: "status-badge--success",
  warning: "status-badge--warning",
  danger: "status-badge--danger",
};

export function StatusBadge({ children, className = "", variant = "neutral" }) {
  const variantClass = variants[variant] || "status-badge--neutral";

  return (
    <span className={`status-badge ${variantClass} ${className}`.trim()}>
      {children}
    </span>
  );
}
