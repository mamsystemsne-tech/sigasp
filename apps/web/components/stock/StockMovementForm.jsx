"use client";

import { useEffect, useMemo, useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { SelectField, TextAreaField, TextField } from "../ui/form-fields.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";

function newKey() {
  return globalThis.crypto?.randomUUID?.() || "";
}

export function StockMovementForm({ onSaved }) {
  const { api } = useAuth();
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [lots, setLots] = useState([]);
  const [productId, setProductId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [lotId, setLotId] = useState("");
  const [operation, setOperation] = useState("IN");
  const [quantity, setQuantity] = useState("");
  const [referenceCode, setReferenceCode] = useState("");
  const [reason, setReason] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(newKey);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.listStockProducts(1, "", 100),
      api.listStockLocations(1, "true", 100),
    ]).then(([productPage, locationPage]) => {
      if (!active) return;
      setProducts(productPage.items.filter((product) => product.isActive));
      setLocations(locationPage.items.filter((location) => location.isActive ?? location.is_active));
    }).catch((requestError) => {
      if (active) setError(describeApiError(requestError));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [api]);

  const product = useMemo(() => products.find((item) => item.id === productId), [products, productId]);
  const productTracksLots = product?.lotTrackingEnabled ?? product?.lot_tracking_enabled === true;

  useEffect(() => {
    if (!productTracksLots) {
      setLots([]);
      setLotId("");
      return undefined;
    }
    let active = true;
    api.listLots(product.id, 1, "active", "", 100)
      .then((result) => {
        if (active) setLots(result.items.filter((lot) => !lot.expiresOn || lot.expiresOn >= new Date().toISOString().slice(0, 10)));
      })
      .catch((requestError) => {
        if (active) setError(describeApiError(requestError));
      });
    return () => { active = false; };
  }, [api, product, productTracksLots]);

  function changed(setter) {
    return (event) => {
      setter(event.target.value);
      setIdempotencyKey(newKey());
    };
  }

  async function submit(event) {
    event.preventDefault();
    const numericQuantity = Number(quantity);
    if (!Number.isSafeInteger(numericQuantity) || numericQuantity <= 0 || !idempotencyKey) return;
    setBusy(true);
    setError(null);
    try {
      await api.recordStockMovement({
        productId,
        ...(locationId ? { locationId } : {}),
        ...(productTracksLots && lotId ? { lotId } : {}),
        operation,
        quantity: numericQuantity,
        referenceCode: referenceCode.trim() || null,
        reason: reason.trim(),
        idempotencyKey,
        metadata: {},
      });
      setQuantity("");
      setReferenceCode("");
      setReason("");
      setLotId("");
      setIdempotencyKey(newKey());
      onSaved();
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <LibraryFormPanel id="stock-movement-form" title="Enregistrer un mouvement append-only"
      description="Les sorties insuffisantes, produits inactifs et lots expirés/rappelés sont refusés par l’API. Sans emplacement, le mouvement rejoint la position virtuelle non allouée.">
      {error && <AlertMessage title="Mouvement impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
      {loading ? <p className="loading-note" role="status">Chargement des produits et emplacements…</p> : (
        <form id="stock-movement-create" className="form-stack" onSubmit={submit}>
          <SelectField id="stock-movement-product" label="Produit" value={productId} onChange={changed(setProductId)} required>
            <option value="">Choisir un produit actif</option>
            {products.map((item) => <option key={item.id} value={item.id}>{item.sku} · {item.name}</option>)}
          </SelectField>
          <SelectField id="stock-movement-location" label="Emplacement (facultatif)" value={locationId} onChange={changed(setLocationId)}>
            <option value="">Stock non alloué</option>
            {locations.map((item) => <option key={item.id} value={item.id}>{item.warehouseCode || item.warehouse_code} · {item.code} · {item.name}</option>)}
          </SelectField>
          {productTracksLots && <SelectField id="stock-movement-lot" label="Lot actif" value={lotId} onChange={changed(setLotId)} required>
            <option value="">Choisir un lot actif et non expiré</option>
            {lots.map((lot) => <option key={lot.id} value={lot.id}>{lot.lotNumber}{lot.expiresOn ? ` · ${lot.expiresOn}` : ""}</option>)}
          </SelectField>}
          <div className="form-grid form-grid--two">
            <SelectField id="stock-movement-direction" label="Sens" value={operation} onChange={changed(setOperation)}>
              <option value="IN">Entrée</option><option value="OUT">Sortie</option>
            </SelectField>
            <TextField id="stock-movement-quantity" label={`Quantité entière${product ? ` (${product.unit})` : ""}`} type="number" min="1" step="1" value={quantity} onChange={changed(setQuantity)} required />
          </div>
          <TextField id="stock-movement-reference" label="Référence (facultative)" maxLength={120} value={referenceCode} onChange={changed(setReferenceCode)} />
          <TextAreaField id="stock-movement-reason" label="Motif" minLength={2} maxLength={2000} value={reason} onChange={changed(setReason)} required />
          <Button type="submit" disabled={busy || loading || products.length === 0}>{busy ? "Enregistrement…" : "Enregistrer le mouvement"}</Button>
        </form>
      )}
    </LibraryFormPanel>
  );
}
