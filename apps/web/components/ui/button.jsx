const variants = {
  primary: "button--primary",
  secondary: "button--secondary",
  quiet: "button--quiet",
};

const sizes = {
  default: "",
  small: "button--small",
  icon: "button--icon",
};

export function Button({
  children,
  className = "",
  type = "button",
  variant = "primary",
  size = "default",
  ...props
}) {
  const variantClass = variants[variant] || variants.primary;
  const sizeClass = sizes[size] || sizes.default;

  return (
    <button
      className={`button ${variantClass} ${sizeClass} ${className}`.trim()}
      type={type}
      {...props}
    >
      {children}
    </button>
  );
}
