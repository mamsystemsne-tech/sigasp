import { Button } from "./button.jsx";

export function PaginationControls({
  page,
  totalPages,
  onChange,
  disabled = false,
}) {
  if (totalPages <= 1) return null;

  return (
    <nav className="pagination" aria-label="Pagination">
      <Button
        variant="secondary"
        disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Précédent
      </Button>
      <span>Page {page} sur {totalPages}</span>
      <Button
        variant="secondary"
        disabled={disabled || page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Suivant
      </Button>
    </nav>
  );
}
