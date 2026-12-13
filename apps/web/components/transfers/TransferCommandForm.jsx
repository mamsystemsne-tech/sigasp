"use client";

import { useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { SelectField, TextAreaField, TextField } from "../ui/form-fields.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";

function newKey() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function newLine() {
  return { key: newKey(), productId: "", quantity: "1", lotId: "" };
}

function locationLabel(location) {
  return `${location.warehouse_code} · ${location.code} · ${location.name}`;
}

export function TransferCommandForm({
  api,
  locations,
  products,
  lots,
  onSaved,
  onCancel,
}) {
  const [sourceLocationId, setSourceLocationId] = useState("");
  const [destinationLocationId, setDestinationLocationId] = useState("");
  const [reason, setReason] = useState("");
  const [lines, setLines] = useState(() => [newLine()]);
  const [idempotencyKey] = useState(newKey);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function updateLine(key, field, value) {
    setLines((current) => current.map((line) => (
      line.key === key ? { ...line, [field]: value, ...(field === "productId" ? { lotId: "" } : {}) } : line
    )));
    setError(null);
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const duplicateLines = new Set();
    for (const line of lines) {
      const key = `${line.productId}:${line.lotId}`;
      if (duplicateLines.has(key)) {
        setError({ message: "Chaque couple produit/lot ne peut apparaître qu’une fois." });
        setSubmitting(false);
        return;
      }
      duplicateLines.add(key);
    }

    try {
      const result = await api.createTransfer({
        sourceLocationId,
        destinationLocationId,
        reason,
        idempotencyKey,
        lines: lines.map((line) => ({
          productId: line.productId,
          quantity: Number(line.quantity),
          ...(line.lotId ? { lotId: line.lotId } : {}),
        })),
      });
      onSaved(result);
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  const availableLocations = locations.filter((location) => location.is_active && !location.is_virtual);
  const availableProducts = products.filter((product) => product.isActive);
  const locationsReady = availableLocations.length >= 2;

  return (
    <LibraryFormPanel
      id="transfer-create-form"
      title="Nouveau transfert"
      description="La demande crée un transfert en attente. Le stock est déplacé seulement après une exécution explicite, atomique et revalidée par l’API."
    >
      <form className="field-stack" onSubmit={submit}>
        <div className="form-grid form-grid--two">
          <SelectField id="transfer-source-location" label="Emplacement source" value={sourceLocationId}
            onChange={(event) => setSourceLocationId(event.target.value)} required>
            <option value="">Choisir une source</option>
            {availableLocations.map((location) => (
              <option key={location.id} value={location.id}>{locationLabel(location)}</option>
            ))}
          </SelectField>
          <SelectField id="transfer-destination-location" label="Emplacement destination" value={destinationLocationId}
            onChange={(event) => setDestinationLocationId(event.target.value)} required>
            <option value="">Choisir une destination</option>
            {availableLocations.filter((location) => location.id !== sourceLocationId).map((location) => (
              <option key={location.id} value={location.id}>{locationLabel(location)}</option>
            ))}
          </SelectField>
        </div>

        <section className="section-stack" aria-labelledby="transfer-create-lines-title">
          <div className="section-heading">
            <h4 id="transfer-create-lines-title">Produits transférés</h4>
            <Button type="button" variant="secondary" disabled={submitting || lines.length >= 100}
              onClick={() => setLines((current) => [...current, newLine()])}>Ajouter une ligne</Button>
          </div>
          {lines.map((line, index) => {
            const product = availableProducts.find((item) => item.id === line.productId);
            const productLots = lots.filter((lot) => (
              lot.productId === line.productId && lot.status === "active" && Number(lot.onHand) > 0
            ));
            return (
              <div className="form-grid form-grid--two" key={line.key}>
                <SelectField id={`transfer-product-${index + 1}`} label={`Produit ${index + 1}`}
                  value={line.productId} onChange={(event) => updateLine(line.key, "productId", event.target.value)} required>
                  <option value="">Choisir un produit actif</option>
                  {availableProducts.map((item) => (
                    <option key={item.id} value={item.id}>{item.sku} · {item.name}</option>
                  ))}
                </SelectField>
                <TextField id={`transfer-quantity-${index + 1}`} label={`Quantité ${index + 1}`}
                  type="number" inputMode="numeric" min="1" step="1" value={line.quantity}
                  onChange={(event) => updateLine(line.key, "quantity", event.target.value)} required />
                {product?.lotTrackingEnabled && (
                  <SelectField id={`transfer-lot-${index + 1}`} label={`Lot actif ${index + 1}`}
                    value={line.lotId} onChange={(event) => updateLine(line.key, "lotId", event.target.value)} required>
                    <option value="">Choisir un lot avec stock</option>
                    {productLots.map((lot) => (
                      <option key={lot.id} value={lot.id}>{lot.lotNumber} · stock {lot.onHand}</option>
                    ))}
                  </SelectField>
                )}
                {lines.length > 1 && (
                  <Button type="button" variant="secondary" disabled={submitting}
                    onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))}>
                    Retirer la ligne {index + 1}
                  </Button>
                )}
                {product?.lotTrackingEnabled && productLots.length === 0 && (
                  <p className="field-hint">Aucun lot actif avec solde positif n’est disponible pour ce produit.</p>
                )}
              </div>
            );
          })}
        </section>

        <TextAreaField id="transfer-reason" label="Motif" minLength={2} maxLength={2000}
          value={reason} onChange={(event) => setReason(event.target.value)} required />
        {!locationsReady && <p className="field-hint">Il faut deux emplacements physiques actifs pour créer un transfert.</p>}
        {!availableProducts.length && <p className="field-hint">Aucun produit actif n’est disponible.</p>}
        {error && <AlertMessage title="Création impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
        <div className="form-actions">
          <Button type="submit" disabled={submitting || !locationsReady || !availableProducts.length
            || lines.some((line) => !line.productId || !Number.isInteger(Number(line.quantity))
              || Number(line.quantity) < 1
              || (availableProducts.find((product) => product.id === line.productId)?.lotTrackingEnabled
                && !line.lotId))}>
            {submitting ? "Création…" : "Créer le transfert"}
          </Button>
          <Button type="button" variant="secondary" disabled={submitting} onClick={onCancel}>Annuler</Button>
        </div>
      </form>
    </LibraryFormPanel>
  );
}
