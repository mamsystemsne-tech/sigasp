export function SurfaceCard({ children, className = "", title, headingLevel = 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";

  return (
    <article className={`surface-card ${className}`.trim()}>
      <Heading className="surface-card-title">{title}</Heading>
      {children}
    </article>
  );
}
