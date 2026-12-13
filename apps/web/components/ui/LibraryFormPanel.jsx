/* Adapted from LIBRARY-v0.1.0/apps/web/components/forms/FormLayoutsPage.jsx LayoutCard. */
export function LibraryFormPanel({ id, title, description, children }) {
  return (
    <section id={id} className="library-form-panel" aria-labelledby={`${id}-title`}>
      <header className="library-form-panel__header">
        <h3 id={`${id}-title`}>{title}</h3>
        {description && <p>{description}</p>}
      </header>
      <div className="library-form-panel__body">{children}</div>
    </section>
  );
}
