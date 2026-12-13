"use client";

import { useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { SelectField, TextField } from "../ui/form-fields.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";

function newIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function LotCreateForm({ api, products, onSaved, onCancel }) {
  const [productId, setProductId] = useState("");
  const [lotNumber, setLotNumber] = useState("");
  const [manufacturedOn, setManufacturedOn] = useState("");
  const [expiresOn, setExpiresOn] = useState("");
  const [idempotencyKey] = useState(newIdempotencyKey);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const trackedProducts = products.filter((product) => product.isActive && product.lotTrackingEnabled);
  const selectedProduct = trackedProducts.find((product) => product.id === productId);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.createLot({
        productId,
        lotNumber,
        idempotencyKey,
        ...(manufacturedOn ? { manufacturedOn } : {}),
        ...(expiresOn ? { expiresOn } : {}),
      });
      onSaved();
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <LibraryFormPanel id="lot-create-form" title="Créer un lot"
      description="Le produit doit déjà être actif et configuré pour le suivi par lot. L’API garantit l’unicité et l’idempotence.">
      <form className="field-stack" onSubmit={submit}>
        <SelectField id="lot-product" label="Produit suivi par lot" value={productId}
          onChange={(event) => setProductId(event.target.value)} required>
          <option value="">Choisir un produit</option>
          {trackedProducts.map((product) => <option key={product.id} value={product.id}>{product.sku} · {product.name}</option>)}
        </SelectField>
        <TextField id="lot-number" label="Numéro de lot" minLength={1} maxLength={100}
          value={lotNumber} onChange={(event) => setLotNumber(event.target.value)} required />
        <div className="form-grid form-grid--two">
          <TextField id="lot-manufactured-on" label="Fabriqué le" type="date" value={manufacturedOn}
            onChange={(event) => setManufacturedOn(event.target.value)} />
          {selectedProduct?.expiryTrackingEnabled && <TextField id="lot-expires-on" label="Expire le" type="date"
            value={expiresOn} onChange={(event) => setExpiresOn(event.target.value)} required />}
        </div>
        {error && <AlertMessage title="Création du lot impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
        <div className="form-actions">
          <Button type="submit" disabled={submitting || !productId || !lotNumber.trim()
            || (manufacturedOn && expiresOn && manufacturedOn > expiresOn)}>
            {submitting ? "Création…" : "Créer le lot"}
          </Button>
          <Button type="button" variant="secondary" disabled={submitting} onClick={onCancel}>Annuler</Button>
        </div>
      </form>
    </LibraryFormPanel>
  );
}
