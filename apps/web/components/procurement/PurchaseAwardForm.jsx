"use client";

import { useRef, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { SelectField } from "../ui/form-fields.jsx";

export function PurchaseAwardForm({ api, requestId, quotes, onSaved }) {
  const eligibleQuotes = quotes.filter((quote) => quote.status === "submitted");
  const [quoteId, setQuoteId] = useState(eligibleQuotes[0]?.id || "");
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const idempotency = useRef(null);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const signature = quoteId;
    if (!idempotency.current || idempotency.current.signature !== signature) {
      idempotency.current = { signature, key: globalThis.crypto.randomUUID() };
    }
    try {
      const result = await api.awardPurchaseQuote(requestId, {
        quoteId,
        idempotencyKey: idempotency.current.key,
      });
      onSaved(result);
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  if (eligibleQuotes.length === 0) return null;

  return (
    <LibraryFormPanel
      id="purchase-award-form"
      title="Attribuer une offre"
      description="L'attribution emet une commande fournisseur et ecarte les autres offres soumises. Une approbation liee doit deja etre approuvee."
    >
      <form className="field-stack" onSubmit={submit}>
        <SelectField
          id="purchase-award-quote"
          label="Offre a attribuer"
          value={quoteId}
          onChange={(event) => {
            setQuoteId(event.target.value);
            setConfirmed(false);
            idempotency.current = null;
            setError(null);
          }}
          required
        >
          {eligibleQuotes.map((quote) => (
            <option key={quote.id} value={quote.id}>
              {quote.quoteReference} - {quote.supplierName} - {quote.totalAmount} {quote.currency}
            </option>
          ))}
        </SelectField>
        <label className="checkbox-field" htmlFor="purchase-award-confirm">
          <input
            id="purchase-award-confirm"
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            required
          />
          <span>Je confirme l'attribution et l'emission de la commande fournisseur.</span>
        </label>
        {error && <AlertMessage title="Attribution impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
        <div className="form-actions">
          <Button id="purchase-award-submit" type="submit" disabled={submitting || !confirmed || !quoteId}>
            {submitting ? "Attribution..." : "Attribuer et creer la commande"}
          </Button>
        </div>
      </form>
    </LibraryFormPanel>
  );
}
