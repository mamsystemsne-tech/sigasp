export function EmptyState({ title, description, action }) {
  return (
    <div className="empty-state" role="status">
      <span className="empty-state-mark" aria-hidden="true">—</span>
      <p>{title}</p>
      <span>{description}</span>
      {action}
    </div>
  );
}
