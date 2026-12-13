"use client";

import { useEffect, useRef, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { SelectField, TextField } from "../ui/form-fields.jsx";

export function PurchaseQuoteForm({ api, request, existingSupplierIds = [], onSaved }) {
  const [suppliers, setSuppliers] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [supplierError, setSupplierError] = useState(null);
  const [supplierId, setSupplierId] = useState("");
  const [quoteReference, setQuoteReference] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("0");
  const [prices, setPrices] = useState(() => request.lines.map(() => ""));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const idempotency = useRef(null);

  useEffect(() => {
    let active = true;
    setLoadingSuppliers(true);
    api.listSuppliers(1, "", "true", 100)
      .then((result) => {
        if (!active) return;
        setSuppliers(result.items.filter((supplier) => supplier.isActive));
        setSupplierError(null);
      })
      .catch((requestError) => {
        if (active) setSupplierError(describeApiError(requestError));
      })
      .finally(() => {
        if (active) setLoadingSuppliers(false);
      });
    return () => {
      active = false;
    };
  }, [api]);

  const availableSuppliers = suppliers.filter((supplier) => !existingSupplierIds.includes(supplier.id));

  function invalidateKey() {
    idempotency.current = null;
    setError(null);
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const payload = {
      supplierId,
      quoteReference,
      currency: request.currency,
      deliveryDays: Number(deliveryDays),
      lines: request.lines.map((line, index) => ({
        requestLineId: line.id,
        unitPrice: prices[index],
        notes: "",
      })),
    };
    const signature = JSON.stringify(payload);
    if (!idempotency.current || idempotency.current.signature !== signature) {
      idempotency.current = { signature, key: globalThis.crypto.randomUUID() };
    }
    try {
      const quote = await api.createPurchaseQuote(request.id, {
        ...payload,
        idempotencyKey: idempotency.current.key,
      });
      onSaved(quote);
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <LibraryFormPanel
      id="purchase-quote-create-form"
      title="Déposer une offre"
      description={`L’offre doit chiffrer chaque ligne de la demande dans la devise ${request.currency}. Un seul dépôt est accepté par fournisseur.`}
    >
      {supplierError && <AlertMessage title="Fournisseurs indisponibles">{supplierError.message}</AlertMessage>}
      <form className="field-stack" onSubmit={submit}>
        <div className="form-grid form-grid--two">
          <SelectField
            id="purchase-quote-supplier"
            label="Fournisseur actif"
            value={supplierId}
            onChange={(event) => {
              setSupplierId(event.target.value);
              invalidateKey();
            }}
            disabled={loadingSuppliers || availableSuppliers.length === 0}
            required
          >
            <option value="">Sélectionner un fournisseur</option>
            {availableSuppliers.map((supplier) => (
              <option key={supplier.id} value={supplier.id}>{supplier.code} · {supplier.name}</option>
            ))}
          </SelectField>
          <TextField
            id="purchase-quote-reference"
            label="Référence de l’offre"
            value={quoteReference}
            onChange={(event) => {
              setQuoteReference(event.target.value);
              invalidateKey();
            }}
            maxLength={100}
            required
          />
          <TextField
            id="purchase-quote-currency"
            label="Devise"
            value={request.currency}
            disabled
            readOnly
          />
          <TextField
            id="purchase-quote-delivery-days"
            label="Délai de livraison (jours)"
            type="number"
            min={0}
            max={3650}
            step={1}
            value={deliveryDays}
            onChange={(event) => {
              setDeliveryDays(event.target.value);
              invalidateKey();
            }}
            required
          />
        </div>
        <div className="section-stack" aria-label="Prix des lignes de l’offre">
          <h4>Prix unitaires proposés</h4>
          {request.lines.map((line, index) => (
            <TextField
              key={line.id}
              id={`purchase-quote-line-${index}-price`}
              label={`${line.lineNumber}. ${line.description} · ${line.quantity} ${line.unit}`}
              type="text"
              inputMode="decimal"
              pattern="[0-9]{1,14}([.][0-9]{1,4})?"
              maxLength={19}
              value={prices[index] || ""}
              onChange={(event) => {
                setPrices((current) => current.map((price, priceIndex) => (
                  priceIndex === index ? event.target.value : price
                )));
                invalidateKey();
              }}
              required
            />
          ))}
        </div>
        {availableSuppliers.length === 0 && !loadingSuppliers && !supplierError && (
          <p className="field-hint" role="status">Aucun fournisseur actif non sollicité ne peut déposer d’offre.</p>
        )}
        {error && <AlertMessage title="Dépôt impossible">{error.message}</AlertMessage>}
        <div className="form-actions">
          <Button id="purchase-quote-submit" type="submit" disabled={submitting || loadingSuppliers || availableSuppliers.length === 0}>
            {submitting ? "Dépôt…" : "Déposer l’offre"}
          </Button>
        </div>
      </form>
    </LibraryFormPanel>
  );
}
