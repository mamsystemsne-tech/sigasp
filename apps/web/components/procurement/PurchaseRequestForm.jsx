"use client";

import { useEffect, useRef, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { SelectField, TextAreaField, TextField } from "../ui/form-fields.jsx";

const newLine = () => ({ productId: "", description: "", quantity: "1", unit: "unit", estimatedUnitPrice: "" });

export function PurchaseRequestForm({ api, canReadStock, onSaved, onCancel }) {
  const [values, setValues] = useState({
    code: "",
    title: "",
    description: "",
    currency: "EUR",
    requiredBy: "",
    lines: [newLine()],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productReadError, setProductReadError] = useState(false);
  const idempotency = useRef(null);

  useEffect(() => {
    if (!canReadStock) return undefined;
    let active = true;
    setProductsLoading(true);
    api.listStockProducts(1, "", 100)
      .then((result) => {
        if (active) setProducts(result.items.filter((product) => product.isActive));
        if (active) setProductReadError(false);
      })
      .catch(() => {
        if (active) {
          setProducts([]);
          setProductReadError(true);
        }
      })
      .finally(() => {
        if (active) setProductsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, canReadStock]);

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setError(null);
    idempotency.current = null;
  }

  function updateLine(index, field, value) {
    setValues((current) => ({
      ...current,
      lines: current.lines.map((line, lineIndex) => (
        lineIndex === index ? { ...line, [field]: value } : line
      )),
    }));
    setError(null);
    idempotency.current = null;
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const payload = {
      code: values.code,
      title: values.title,
      description: values.description,
      currency: values.currency,
      ...(values.requiredBy ? { requiredBy: values.requiredBy } : {}),
      lines: values.lines.map((line) => ({
        ...(line.productId ? { productId: line.productId } : {}),
        description: line.description,
        quantity: line.quantity,
        unit: line.unit,
        ...(line.estimatedUnitPrice !== "" ? { estimatedUnitPrice: line.estimatedUnitPrice } : {}),
      })),
    };
    const signature = JSON.stringify(payload);
    if (!idempotency.current || idempotency.current.signature !== signature) {
      idempotency.current = { signature, key: globalThis.crypto.randomUUID() };
    }
    try {
      const result = await api.createPurchaseRequest({
        ...payload,
        idempotencyKey: idempotency.current.key,
      });
      onSaved(result, "Demande d’achat créée.");
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <LibraryFormPanel
      id="purchase-request-create-form"
      title="Nouvelle demande d’achat"
      description="Les quantités et prix estimés sont transmis sous forme décimale. Associez un produit catalogue pour rendre la ligne stockable à la réception; sans association, elle reste non stockable."
    >
      <form className="field-stack" onSubmit={submit}>
        <div className="form-grid form-grid--two">
          <TextField
            id="purchase-request-code"
            label="Code de la demande"
            value={values.code}
            onChange={(event) => update("code", event.target.value)}
            maxLength={80}
            pattern="[A-Za-z0-9._\-]+"
            required
          />
          <TextField
            id="purchase-request-title"
            label="Intitulé"
            value={values.title}
            onChange={(event) => update("title", event.target.value)}
            maxLength={180}
            required
          />
        </div>
        <TextAreaField
          id="purchase-request-description"
          label="Description"
          value={values.description}
          onChange={(event) => update("description", event.target.value)}
          maxLength={10000}
          rows={3}
        />
        <div className="form-grid form-grid--two">
          <TextField
            id="purchase-request-currency"
            label="Devise (code ISO à 3 lettres)"
            value={values.currency}
            onChange={(event) => update("currency", event.target.value.toUpperCase())}
            maxLength={3}
            minLength={3}
            pattern="[A-Za-z]{3}"
            required
          />
          <TextField
            id="purchase-request-required-by"
            label="Date souhaitée"
            type="date"
            value={values.requiredBy}
            onChange={(event) => update("requiredBy", event.target.value)}
          />
        </div>
        <div className="section-stack" aria-label="Lignes de la demande">
          {productReadError && (
            <p className="field-hint" role="status">
              Le catalogue Stock est indisponible; sans association de produit, les lignes ne seront pas stockables à la réception.
            </p>
          )}
          <div className="section-heading">
            <h4>Lignes demandées</h4>
            <Button
              type="button"
              variant="secondary"
              disabled={submitting || values.lines.length >= 100}
              onClick={() => update("lines", [...values.lines, newLine()])}
            >Ajouter une ligne</Button>
          </div>
          {values.lines.map((line, index) => (
            <fieldset className="library-form-panel__body field-stack" key={index}>
              <legend>Ligne {index + 1}</legend>
              <TextField
                id={`purchase-request-line-${index}-description`}
                label="Désignation"
                value={line.description}
                onChange={(event) => updateLine(index, "description", event.target.value)}
                maxLength={500}
                required
              />
              {canReadStock && (
                <SelectField
                  id={`purchase-request-line-${index}-product`}
                  label="Produit catalogue (optionnel)"
                  value={line.productId}
                  onChange={(event) => {
                    const productId = event.target.value;
                    const selected = products.find((product) => product.id === productId);
                    setValues((current) => ({
                      ...current,
                      lines: current.lines.map((item, lineIndex) => (
                        lineIndex === index
                          ? { ...item, productId, unit: selected?.unit || "unit" }
                          : item
                      )),
                    }));
                    setError(null);
                    idempotency.current = null;
                  }}
                  disabled={productsLoading}
                  hint={productsLoading ? "Chargement des produits actifs…" : undefined}
                >
                  <option value="">Aucune association catalogue</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.sku} · {product.name}
                    </option>
                  ))}
                </SelectField>
              )}
              <div className="form-grid form-grid--three">
                <TextField
                  id={`purchase-request-line-${index}-quantity`}
                  label="Quantité"
                  type="text"
                  inputMode="decimal"
                  value={line.quantity}
                  onChange={(event) => updateLine(index, "quantity", event.target.value)}
                  pattern="[0-9]{1,15}([.][0-9]{1,3})?"
                  maxLength={19}
                  required
                />
                <TextField
                  id={`purchase-request-line-${index}-unit`}
                  label="Unité"
                  value={line.unit}
                  onChange={(event) => updateLine(index, "unit", event.target.value)}
                  maxLength={40}
                  disabled={Boolean(line.productId)}
                  required
                />
                <TextField
                  id={`purchase-request-line-${index}-price`}
                  label="Prix unitaire estimé (optionnel)"
                  type="text"
                  inputMode="decimal"
                  value={line.estimatedUnitPrice}
                  onChange={(event) => updateLine(index, "estimatedUnitPrice", event.target.value)}
                  pattern="[0-9]{1,14}([.][0-9]{1,4})?"
                  maxLength={19}
                />
              </div>
              {values.lines.length > 1 && (
                <Button
                  type="button"
                  variant="quiet"
                  disabled={submitting}
                  onClick={() => update("lines", values.lines.filter((_, lineIndex) => lineIndex !== index))}
                >Retirer la ligne {index + 1}</Button>
              )}
            </fieldset>
          ))}
        </div>
        {error && <AlertMessage title="Création impossible">{error.message}</AlertMessage>}
        <div className="form-actions">
          <Button type="submit" disabled={submitting}>
            {submitting ? "Création…" : "Créer la demande"}
          </Button>
          <Button type="button" variant="secondary" disabled={submitting} onClick={onCancel}>
            Annuler
          </Button>
        </div>
      </form>
    </LibraryFormPanel>
  );
}
