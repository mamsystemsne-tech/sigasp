"use client";

import { useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { TextField, SelectField } from "../ui/form-fields.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";

const TITLES = { product: "produit", warehouse: "entrepôt", location: "emplacement" };

function initialValues(type, record) {
  return {
    code: record?.code || "",
    sku: record?.sku || "",
    name: record?.name || "",
    description: record?.description || "",
    unit: record?.unit || "unit",
    warehouseId: record?.warehouse_id || "",
    lotTrackingEnabled: record?.lotTrackingEnabled || false,
    expiryTrackingEnabled: record?.expiryTrackingEnabled || false,
    isActive: record?.isActive ?? record?.is_active ?? true,
  };
}

export function StockMasterForm({ api, type, record = null, warehouses = [], onSaved, onCancel }) {
  const [values, setValues] = useState(() => initialValues(type, record));
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const editing = Boolean(record);
  const title = TITLES[type];

  function set(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setError(null);
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      let result;
      if (type === "product") {
        result = editing
          ? await api.updateStockProduct(record.id, {
            expectedVersion: record.version,
            name: values.name,
            description: values.description,
            isActive: values.isActive,
          })
          : await api.createStockProduct({
            sku: values.sku,
            name: values.name,
            description: values.description,
            unit: values.unit,
            lotTrackingEnabled: values.lotTrackingEnabled,
            expiryTrackingEnabled: values.expiryTrackingEnabled,
          });
      } else if (type === "warehouse") {
        result = editing
          ? await api.updateStockWarehouse(record.id, {
            expectedVersion: record.version,
            name: values.name,
            isActive: values.isActive,
          })
          : await api.createStockWarehouse({ code: values.code, name: values.name });
      } else {
        result = editing
          ? await api.updateStockLocation(record.id, {
            expectedVersion: record.version,
            name: values.name,
            isActive: values.isActive,
          })
          : await api.createStockLocation({
            warehouseId: values.warehouseId,
            code: values.code,
            name: values.name,
          });
      }
      onSaved(result, `${title[0].toUpperCase()}${title.slice(1)} ${editing ? "modifié" : "créé"}.`);
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <LibraryFormPanel
      id={`stock-${type}-form`}
      title={`${editing ? "Modifier" : "Nouveau"} ${title}`}
      description={editing
        ? "Les identifiants et les références historiques restent immuables. La mise à jour exige la version affichée."
        : "Les champs et contraintes sont validés par l’API tenant-scoped."}
    >
      <form className="field-stack" onSubmit={submit}>
        {!editing && type === "product" && (
          <>
            <TextField id="stock-product-sku" label="SKU" value={values.sku} maxLength={80}
              onChange={(event) => set("sku", event.target.value)} required />
            <TextField id="stock-product-unit" label="Unité" value={values.unit} maxLength={40}
              onChange={(event) => set("unit", event.target.value)} required />
            <label className="checkbox-field"><input type="checkbox" checked={values.lotTrackingEnabled}
              onChange={(event) => set("lotTrackingEnabled", event.target.checked)} />Suivi par lot</label>
            <label className="checkbox-field"><input type="checkbox" checked={values.expiryTrackingEnabled}
              disabled={!values.lotTrackingEnabled}
              onChange={(event) => set("expiryTrackingEnabled", event.target.checked)} />Suivi des dates d’expiration</label>
          </>
        )}
        {!editing && type === "warehouse" && (
          <TextField id="stock-warehouse-code" label="Code entrepôt" value={values.code} maxLength={80}
            pattern="[A-Za-z0-9._\-]+" onChange={(event) => set("code", event.target.value)} required />
        )}
        {!editing && type === "location" && (
          <SelectField id="stock-location-warehouse" label="Entrepôt" value={values.warehouseId}
            onChange={(event) => set("warehouseId", event.target.value)} required>
            <option value="">Choisir un entrepôt</option>
            {warehouses.filter((warehouse) => warehouse.is_active).map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>{warehouse.code} · {warehouse.name}</option>
            ))}
          </SelectField>
        )}
        {!editing && type === "location" && (
          <TextField id="stock-location-code" label="Code emplacement" value={values.code} maxLength={80}
            pattern="[A-Za-z0-9._\-]+" onChange={(event) => set("code", event.target.value)} required />
        )}
        {editing && <p className="field-hint"><strong>Code immuable :</strong> {record.sku || record.code}</p>}
        <TextField id="stock-master-name" label="Nom" value={values.name} maxLength={180}
          onChange={(event) => set("name", event.target.value)} required />
        {!editing && type === "product" && (
          <label className="field" htmlFor="stock-product-description">Description
            <textarea id="stock-product-description" maxLength={5000} value={values.description}
              onChange={(event) => set("description", event.target.value)} />
          </label>
        )}
        {editing && (
          <label className="checkbox-field"><input type="checkbox" checked={values.isActive}
            onChange={(event) => set("isActive", event.target.checked)} />Actif</label>
        )}
        {error && <AlertMessage title="Enregistrement impossible" requestId={error.requestId}>{error.message}</AlertMessage>}
        <div className="form-actions">
          <Button type="submit" disabled={submitting || (type === "location" && !editing && warehouses.every((warehouse) => !warehouse.is_active))}>
            {submitting ? "Enregistrement…" : editing ? "Enregistrer" : `Créer ${title}`}
          </Button>
          <Button type="button" variant="secondary" disabled={submitting} onClick={onCancel}>Annuler</Button>
        </div>
      </form>
    </LibraryFormPanel>
  );
}
