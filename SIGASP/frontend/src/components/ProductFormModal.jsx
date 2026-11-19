import { useState } from "react";
import { FormCard } from "./FormCard";
import { Modal } from "./Modal";

const emptyProduct = {
  sku: "",
  name: "",
  productCode: "",
  categoryCode: "",
  productTypeCode: "",
  unit: "",
  unitOfMeasure: "",
  whoFamily: "",
  clic: "",
  manufacturerId: "",
  qualityCategory: "",
  dosage: "",
  pharmaceuticalForm: "",
  barcode: "",
  gtin: "",
  batchTracking: false,
  expiryTracking: false,
  coldChainRequired: false,
  narcoticControlled: false,
  minStockLevel: "0",
  maxStockLevel: "0",
  unitPrice: "0",
  reorderLevel: "0",
  channels: "",
  serviceCapabilities: "",
  metadata: "",
  description: ""
};

function parseMetadata(value) {
  if (!value || !value.trim()) {
    return {};
  }

  try {
    return JSON.parse(value);
  } catch (error) {
    return null;
  }
}

function buildProductPayload(row) {
  return {
    sku: row.sku.trim(),
    name: row.name.trim(),
    productCode: row.productCode.trim(),
    categoryCode: row.categoryCode.trim(),
    productTypeCode: row.productTypeCode.trim(),
    unit: row.unit.trim() || "piece",
    unitOfMeasure: row.unitOfMeasure.trim(),
    whoFamily: row.whoFamily.trim(),
    clic: row.clic.trim(),
    manufacturerId: row.manufacturerId ? Number(row.manufacturerId) : undefined,
    qualityCategory: row.qualityCategory.trim(),
    dosage: row.dosage.trim(),
    pharmaceuticalForm: row.pharmaceuticalForm.trim(),
    barcode: row.barcode.trim(),
    gtin: row.gtin.trim(),
    batchTracking: Boolean(row.batchTracking),
    expiryTracking: Boolean(row.expiryTracking),
    coldChainRequired: Boolean(row.coldChainRequired),
    narcoticControlled: Boolean(row.narcoticControlled),
    minStockLevel: Number(row.minStockLevel) || 0,
    maxStockLevel: Number(row.maxStockLevel) || 0,
    channels: row.channels
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean),
    serviceCapabilities: row.serviceCapabilities
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((serviceCode) => ({ serviceCode, enabled: true })),
    metadata: parseMetadata(row.metadata) ?? {},
    description: row.description.trim(),
    unitPrice: Number(row.unitPrice) || 0,
    reorderLevel: Number(row.reorderLevel) || 0
  };
}

export function ProductFormModal({ open, onClose, onSubmit, isSubmitting, manufacturers = [] }) {
  const [rows, setRows] = useState([emptyProduct]);
  const [formError, setFormError] = useState(null);

  function updateRow(index, field, value) {
    setRows((prevRows) =>
      prevRows.map((row, rowIndex) =>
        rowIndex === index
          ? {
              ...row,
              [field]: value
            }
          : row
      )
    );
  }

  function addRow() {
    setRows((prevRows) => [...prevRows, emptyProduct]);
  }

  function removeRow(index) {
    setRows((prevRows) => prevRows.filter((_, rowIndex) => rowIndex !== index));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError(null);

    const payloads = rows.map((row) => buildProductPayload(row));
    const invalidMetadata = rows.some((row) => row.metadata && parseMetadata(row.metadata) === null);

    if (invalidMetadata) {
      setFormError("La metadata contient un JSON invalide. Corrigez ou videz ce champ.");
      return;
    }

    onSubmit(payloads);
  }

  function renderRowHeader(index) {
    return (
      <div className="mb-4 flex items-center justify-between rounded-3xl bg-slate-50 px-5 py-4">
        <div>
          <p className="font-medium text-slate-900">Produit {index + 1}</p>
          <p className="text-sm text-slate-500">Ajouter un produit individuel ou plusieurs lignes dans le même lot.</p>
        </div>
        {rows.length > 1 ? (
          <button
            type="button"
            className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700"
            onClick={() => removeRow(index)}
          >
            Supprimer
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <Modal
      open={open}
      title="Ajouter un ou plusieurs produits"
      description="Créez un produit unique ou choisissez plusieurs lignes pour ajouter un lot de produits simultanément."
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={addRow}
          >
            Ajouter une ligne
          </button>
          <button
            type="submit"
            form="product-batch-form"
            disabled={isSubmitting}
            className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {isSubmitting ? "Enregistrement..." : "Enregistrer les produits"}
          </button>
        </div>
      }
    >
      <FormCard title="Formulaire produits" description="Remplissez une ou plusieurs lignes et soumettez pour créer les produits. Le champ metadata doit être un JSON valide ou vide.">
        <form id="product-batch-form" className="space-y-6" onSubmit={handleSubmit}>
          {rows.map((row, index) => (
            <div key={index} className="space-y-4 rounded-[28px] border border-slate-200 bg-slate-50 p-5">
              {renderRowHeader(index)}
              <div className="grid gap-4 md:grid-cols-2">
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="PRD-IT-001" value={row.sku} onChange={(event) => updateRow(index, "sku", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Nom du produit" value={row.name} onChange={(event) => updateRow(index, "name", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Code produit" value={row.productCode} onChange={(event) => updateRow(index, "productCode", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Catégorie" value={row.categoryCode} onChange={(event) => updateRow(index, "categoryCode", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Type de produit" value={row.productTypeCode} onChange={(event) => updateRow(index, "productTypeCode", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Unité de mesure" value={row.unitOfMeasure} onChange={(event) => updateRow(index, "unitOfMeasure", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Famille WHO" value={row.whoFamily} onChange={(event) => updateRow(index, "whoFamily", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="CLIC" value={row.clic} onChange={(event) => updateRow(index, "clic", event.target.value)} />
                <select className="rounded-2xl border border-slate-200 px-4 py-3" value={row.manufacturerId} onChange={(event) => updateRow(index, "manufacturerId", event.target.value)}>
                  <option value="">Fabricant</option>
                  {manufacturers.map((manufacturer) => (
                    <option key={manufacturer.id} value={manufacturer.id}>
                      {manufacturer.name}
                    </option>
                  ))}
                </select>
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Qualité" value={row.qualityCategory} onChange={(event) => updateRow(index, "qualityCategory", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Dosage" value={row.dosage} onChange={(event) => updateRow(index, "dosage", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Forme pharmaceutique" value={row.pharmaceuticalForm} onChange={(event) => updateRow(index, "pharmaceuticalForm", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" type="number" min="0" placeholder="Prix unitaire" value={row.unitPrice} onChange={(event) => updateRow(index, "unitPrice", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Barcode" value={row.barcode} onChange={(event) => updateRow(index, "barcode", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="GTIN" value={row.gtin} onChange={(event) => updateRow(index, "gtin", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" type="number" min="0" placeholder="Seuil d'alerte" value={row.reorderLevel} onChange={(event) => updateRow(index, "reorderLevel", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" type="number" min="0" placeholder="Stock minimum" value={row.minStockLevel} onChange={(event) => updateRow(index, "minStockLevel", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" type="number" min="0" placeholder="Stock maximum" value={row.maxStockLevel} onChange={(event) => updateRow(index, "maxStockLevel", event.target.value)} />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={row.batchTracking} onChange={(event) => updateRow(index, "batchTracking", event.target.checked)} />
                  Suivi de lot
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={row.expiryTracking} onChange={(event) => updateRow(index, "expiryTracking", event.target.checked)} />
                  Suivi péremption
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={row.coldChainRequired} onChange={(event) => updateRow(index, "coldChainRequired", event.target.checked)} />
                  Chaîne froide
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={row.narcoticControlled} onChange={(event) => updateRow(index, "narcoticControlled", event.target.checked)} />
                  Contrôle narcotique
                </label>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Canaux (ex: centres, EM, FS, ASC, MSLADIES)" value={row.channels} onChange={(event) => updateRow(index, "channels", event.target.value)} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Services (ex: injectable, implant, DIU, labo)" value={row.serviceCapabilities} onChange={(event) => updateRow(index, "serviceCapabilities", event.target.value)} />
              </div>
              <textarea className="min-h-[120px] w-full rounded-2xl border border-slate-200 px-4 py-3" placeholder='Metadata JSON, ex: {"route":"IM"}' value={row.metadata} onChange={(event) => updateRow(index, "metadata", event.target.value)} />
              <textarea className="min-h-[120px] w-full rounded-2xl border border-slate-200 px-4 py-3" placeholder="Description" value={row.description} onChange={(event) => updateRow(index, "description", event.target.value)} />
            </div>
          ))}

          {formError ? <p className="text-sm font-medium text-red-600">{formError}</p> : null}
        </form>
      </FormCard>
    </Modal>
  );
}
