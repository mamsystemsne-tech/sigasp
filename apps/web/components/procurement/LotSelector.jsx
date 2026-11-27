"use client";

import { useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { SelectField } from "../ui/form-fields.jsx";

export function LotSelector({
  api,
  fieldId,
  productId,
  value,
  onChange,
  disabled,
}) {
  const [lots, setLots] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function loadPage(nextPage) {
    setLoading(true);
    setError(null);
    try {
      const result = await api.listLots(productId, nextPage);
      setLots((currentLots) => (
        nextPage === 1 ? result.items : [...currentLots, ...result.items]
      ));
      setPage(nextPage);
      setTotalPages(result.totalPages);
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setLoading(false);
    }
  }

  function handleFocus() {
    if (page === 0 && !loading) loadPage(1);
  }

  return (
    <div className="lot-selector">
      <SelectField
        id={fieldId}
        label="Lot (si requis)"
        hint="La règle de suivi du produit est vérifiée par l’API."
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={handleFocus}
        disabled={disabled || loading}
      >
        <option value="">Aucun lot sélectionné</option>
        {lots.map((lot) => (
          <option key={lot.id} value={lot.id}>
            {lot.lotNumber}{lot.expiresOn ? ` · expire ${lot.expiresOn}` : ""}
          </option>
        ))}
      </SelectField>
      {loading && <span className="field-hint">Chargement des lots actifs…</span>}
      {error && (
        <AlertMessage title="Lots indisponibles" requestId={error.requestId}>
          {error.message}
        </AlertMessage>
      )}
      {!loading && page > 0 && lots.length === 0 && (
        <p className="field-hint">Aucun lot actif trouvé pour ce produit.</p>
      )}
      {page < totalPages && page > 0 && (
        <Button
          variant="quiet"
          disabled={loading || disabled}
          onClick={() => loadPage(page + 1)}
        >
          Charger d’autres lots
        </Button>
      )}
    </div>
  );
}
