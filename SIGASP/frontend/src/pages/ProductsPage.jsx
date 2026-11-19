import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { FormCard } from "../components/FormCard";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { ProductFormModal } from "../components/ProductFormModal";
import { http } from "../services/httpClient";
import { runOfflineCapableMutation } from "../services/offlineMutation";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import { pushNotification } from "../store/notificationStore";

const initialForm = {
  sku: "",
  name: "",
  productCode: "",
  categoryCode: "",
  productTypeCode: "",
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
  channels: "",
  serviceCapabilities: "",
  metadata: "",
  description: "",
  unit: "piece",
  unitPrice: "0",
  reorderLevel: "0"
};

const emptyFilters = {
  categoryCode: "",
  productTypeCode: "",
  whoFamily: "",
  manufacturerId: "",
  qualityCategory: "",
  tracking: ""
};

function uniqueValues(values) {
  return Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b));
}

export function ProductsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(initialForm);
  const [editingProductId, setEditingProductId] = useState(null);
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(emptyFilters);

  const canRead = hasPermission(user?.role, "products:read");
  const canCreate = hasPermission(user?.role, "products:create");
  const canUpdate = hasPermission(user?.role, "products:update");
  const canDelete = hasPermission(user?.role, "products:delete");

  const { data = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: () => http.get("/products"),
    enabled: canRead
  });

  const { data: manufacturers = [] } = useQuery({
    queryKey: ["product-manufacturers"],
    queryFn: () => http.get("/products/manufacturers"),
    enabled: canRead
  });

  const filterOptions = {
    categoryCode: uniqueValues(data.map((product) => product.categoryCode)),
    productTypeCode: uniqueValues(data.map((product) => product.productTypeCode)),
    whoFamily: uniqueValues(data.map((product) => product.whoFamily)),
    qualityCategory: uniqueValues(data.map((product) => product.qualityCategory))
  };

  const normalizedSearch = search.trim().toLowerCase();
  const filteredProducts = data.filter((product) => {
    const matchesSearch = normalizedSearch
      ? (() => {
        const composite = [
          product.sku,
          product.name,
          product.productCode,
          product.categoryCode,
          product.productTypeCode,
          product.whoFamily,
          product.manufacturerName,
          product.qualityCategory,
          ...(Array.isArray(product.channels) ? product.channels : []),
          ...(Array.isArray(product.serviceCapabilities)
            ? product.serviceCapabilities.map((item) => item.serviceCode)
            : [])
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return composite.includes(normalizedSearch);
      })()
      : true;

    const matchesFilters =
      (!filters.categoryCode || product.categoryCode === filters.categoryCode) &&
      (!filters.productTypeCode || product.productTypeCode === filters.productTypeCode) &&
      (!filters.whoFamily || product.whoFamily === filters.whoFamily) &&
      (!filters.qualityCategory || product.qualityCategory === filters.qualityCategory) &&
      (!filters.manufacturerId || Number(product.manufacturerId) === Number(filters.manufacturerId)) &&
      (!filters.tracking || Boolean(product[filters.tracking]));

    return matchesSearch && matchesFilters;
  });

  const createProduct = useMutation({
    mutationFn: async (payload) =>
      runOfflineCapableMutation({
        request: async () => http.post("/products", payload),
        queueTableName: "products",
        queuePayload: payload,
        successMessage: "Produit cree avec succes.",
        queuedMessage: "Produit enregistre hors ligne et en attente de synchronisation."
      }),
    onSuccess: (result) => {
      pushNotification({ type: result.status, title: "Produits", message: result.message });
      setForm(initialForm);
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product-manufacturers"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Produits", message: error.message });
    }
  });

  async function handleCreateProducts(payloads) {
    try {
      for (const payload of payloads) {
        await createProduct.mutateAsync(payload);
      }
      setIsAddModalOpen(false);
    } catch (error) {
      pushNotification({ type: "error", title: "Produits", message: error.message });
    }
  }

  const updateProduct = useMutation({
    mutationFn: async ({ id, payload }) =>
      runOfflineCapableMutation({
        request: async () => http.patch(`/products/${id}`, payload),
        queueTableName: "products",
        queueOperation: "UPDATE",
        queuePayload: payload,
        queueRecordId: id,
        successMessage: "Produit mis a jour avec succes.",
        queuedMessage: "Modification du produit mise en attente localement pour synchronisation."
      }),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Produits",
        message: "Produit mis a jour avec succes."
      });
      setForm(initialForm);
      setEditingProductId(null);
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product-manufacturers"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Produits", message: error.message });
    }
  });

  const deleteProduct = useMutation({
    mutationFn: async (id) =>
      runOfflineCapableMutation({
        request: async () => http.delete(`/products/${id}`),
        queueTableName: "products",
        queueOperation: "DELETE",
        queuePayload: { id },
        queueRecordId: id,
        successMessage: "Produit supprime avec succes.",
        queuedMessage: "Suppression du produit mise en attente localement pour synchronisation."
      }),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Produits",
        message: "Produit supprime avec succes."
      });
      if (editingProductId) {
        setForm(initialForm);
        setEditingProductId(null);
      }
      setPendingDeleteProduct(null);
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Produits", message: error.message });
    }
  });

  function resetForm() {
    setForm(initialForm);
    setEditingProductId(null);
  }

  function startEditing(product) {
    setEditingProductId(product.id);
    setForm({
      sku: product.sku || "",
      name: product.name || "",
      productCode: product.productCode || "",
      categoryCode: product.categoryCode || "",
      productTypeCode: product.productTypeCode || "",
      unitOfMeasure: product.unitOfMeasure || "",
      whoFamily: product.whoFamily || "",
      clic: product.clic || "",
      manufacturerId: product.manufacturerId ? String(product.manufacturerId) : "",
      qualityCategory: product.qualityCategory || "",
      dosage: product.dosage || "",
      pharmaceuticalForm: product.pharmaceuticalForm || "",
      barcode: product.barcode || "",
      gtin: product.gtin || "",
      batchTracking: Boolean(product.batchTracking),
      expiryTracking: Boolean(product.expiryTracking),
      coldChainRequired: Boolean(product.coldChainRequired),
      narcoticControlled: Boolean(product.narcoticControlled),
      minStockLevel: String(product.minStockLevel ?? "0"),
      maxStockLevel: String(product.maxStockLevel ?? "0"),
      channels: Array.isArray(product.channels) ? product.channels.join(", ") : "",
      serviceCapabilities: Array.isArray(product.serviceCapabilities)
        ? product.serviceCapabilities.map((item) => item.serviceCode).join(", ")
        : "",
      metadata: product.metadata ? JSON.stringify(product.metadata, null, 2) : "",
      description: product.description || "",
      unit: product.unit || "piece",
      unitPrice: String(product.unitPrice ?? "0"),
      reorderLevel: String(product.reorderLevel ?? "0")
    });
  }

  function handleDelete(product) {
    if (!product) {
      return;
    }

    deleteProduct.mutate(product.id);
  }

  function handleSubmit(event) {
    event.preventDefault();

    const payload = {
      sku: form.sku.trim(),
      name: form.name.trim(),
      productCode: form.productCode.trim(),
      categoryCode: form.categoryCode.trim(),
      productTypeCode: form.productTypeCode.trim(),
      unitOfMeasure: form.unitOfMeasure.trim(),
      whoFamily: form.whoFamily.trim(),
      clic: form.clic.trim(),
      manufacturerId: form.manufacturerId ? Number(form.manufacturerId) : undefined,
      qualityCategory: form.qualityCategory.trim(),
      dosage: form.dosage.trim(),
      pharmaceuticalForm: form.pharmaceuticalForm.trim(),
      barcode: form.barcode.trim(),
      gtin: form.gtin.trim(),
      batchTracking: Boolean(form.batchTracking),
      expiryTracking: Boolean(form.expiryTracking),
      coldChainRequired: Boolean(form.coldChainRequired),
      narcoticControlled: Boolean(form.narcoticControlled),
      minStockLevel: Number(form.minStockLevel),
      maxStockLevel: Number(form.maxStockLevel),
      channels: form.channels
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean),
      serviceCapabilities: form.serviceCapabilities
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean)
        .map((serviceCode) => ({ serviceCode, enabled: true })),
      metadata: parseMetadataInput(form.metadata),
      description: form.description.trim(),
      unit: form.unit.trim(),
      unitPrice: Number(form.unitPrice),
      reorderLevel: Number(form.reorderLevel)
    };

    if (editingProductId) {
      updateProduct.mutate({ id: editingProductId, payload });
      return;
    }

    createProduct.mutate(payload);
  }

  function parseMetadataInput(value) {
    if (!value || !value.trim()) {
      return {};
    }

    try {
      return JSON.parse(value);
    } catch (error) {
      pushNotification({
        type: "error",
        title: "Produits",
        message: "Le champ metadata doit contenir un JSON valide."
      });
      return {};
    }
  }

  function renderBoolean(value) {
    return value ? "Oui" : "Non";
  }

  function renderCodes(values) {
    const list = Array.isArray(values) ? values.filter(Boolean) : [];

    if (!list.length) {
      return "-";
    }

    return list.slice(0, 3).join(", ") + (list.length > 3 ? ` +${list.length - 3}` : "");
  }

  if (!canRead) {
    return (
      <AppLayout title="Produits" description="Catalogue principal des articles avec seuil d'alerte et prix unitaire.">
        <AccessNotice message="Votre role ne permet pas de consulter le catalogue produits." />
      </AppLayout>
    );
  }

  const columns = [
    { key: "productCode", label: "Code produit" },
    { key: "sku", label: "SKU" },
    { key: "name", label: "Nom" },
    { key: "categoryCode", label: "Catégorie" },
    { key: "productTypeCode", label: "Type" },
    { key: "manufacturerName", label: "Fabricant" },
    { key: "qualityCategory", label: "Qualité" },
    {
      key: "channels",
      label: "Canaux",
      render: (row) => renderCodes(row.channels)
    },
    {
      key: "serviceCapabilities",
      label: "Services",
      render: (row) => renderCodes((row.serviceCapabilities || []).map((item) => item.serviceCode))
    },
    { key: "current_stock", label: "Stock" },
    { key: "reorderLevel", label: "Seuil d'alerte" },
    {
      key: "batchTracking",
      label: "Suivi lot",
      render: (row) => renderBoolean(row.batchTracking)
    },
    {
      key: "expiryTracking",
      label: "Suivi péremption",
      render: (row) => renderBoolean(row.expiryTracking)
    },
    {
      key: "coldChainRequired",
      label: "Chaîne froide",
      render: (row) => renderBoolean(row.coldChainRequired)
    },
    {
      key: "narcoticControlled",
      label: "Contrôle narcotique",
      render: (row) => renderBoolean(row.narcoticControlled)
    }
  ];

  if (canUpdate || canDelete) {
    columns.push({
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex gap-2">
          {canUpdate ? (
            <button
              type="button"
              className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
              onClick={() => startEditing(row)}
            >
              Modifier
            </button>
          ) : null}
          {canDelete ? (
            <button
              type="button"
              className="rounded-full border border-red-200 px-3 py-1 text-xs font-medium text-red-700"
              onClick={() => setPendingDeleteProduct(row)}
            >
              Supprimer
            </button>
          ) : null}
        </div>
      )
    });
  }

  return (
    <AppLayout
      title="Produits"
      description="Catalogue principal des articles avec seuil d'alerte et prix unitaire."
      actions={
        canCreate ? (
          <button
            type="button"
            className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-900"
            onClick={() => setIsAddModalOpen(true)}
          >
            Nouveau produit
          </button>
        ) : null
      }
    >
      <Panel className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">Recherche produit</h2>
            <p className="mt-2 text-sm text-slate-500">Filtrez les produits par SKU, nom, code, fabricant, canaux et services.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
            <input
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm focus:border-ink focus:ring-2 focus:ring-ink/10 sm:w-auto"
              placeholder="Rechercher un produit..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <span className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-600">
              {filteredProducts.length} produit(s)
            </span>
          </div>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3 xl:grid-cols-7">
          <select
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm"
            value={filters.categoryCode}
            onChange={(event) => setFilters({ ...filters, categoryCode: event.target.value })}
          >
            <option value="">Catégorie</option>
            {filterOptions.categoryCode.map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
          <select
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm"
            value={filters.productTypeCode}
            onChange={(event) => setFilters({ ...filters, productTypeCode: event.target.value })}
          >
            <option value="">Type</option>
            {filterOptions.productTypeCode.map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
          <select
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm"
            value={filters.whoFamily}
            onChange={(event) => setFilters({ ...filters, whoFamily: event.target.value })}
          >
            <option value="">Famille WHO</option>
            {filterOptions.whoFamily.map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
          <select
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm"
            value={filters.manufacturerId}
            onChange={(event) => setFilters({ ...filters, manufacturerId: event.target.value })}
          >
            <option value="">Fabricant</option>
            {manufacturers.map((manufacturer) => (
              <option key={manufacturer.id} value={manufacturer.id}>{manufacturer.name}</option>
            ))}
          </select>
          <select
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm"
            value={filters.qualityCategory}
            onChange={(event) => setFilters({ ...filters, qualityCategory: event.target.value })}
          >
            <option value="">Qualité</option>
            {filterOptions.qualityCategory.map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
          <select
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm"
            value={filters.tracking}
            onChange={(event) => setFilters({ ...filters, tracking: event.target.value })}
          >
            <option value="">Traçabilité</option>
            <option value="batchTracking">Lot</option>
            <option value="expiryTracking">Péremption</option>
            <option value="coldChainRequired">Chaîne froide</option>
            <option value="narcoticControlled">Narcotique</option>
          </select>
          <button
            type="button"
            className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700"
            onClick={() => {
              setSearch("");
              setFilters(emptyFilters);
            }}
          >
            Réinitialiser
          </button>
        </div>
      </Panel>
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div>
          {isLoading ? (
            <Panel className="p-8">Chargement des produits...</Panel>
          ) : (
            <DataTable columns={columns} rows={filteredProducts} />
          )}
        </div>

        {editingProductId ? (
          <FormCard
            title="Modifier le produit"
            description="Utiliser un SKU au format PRD-XXXX-000. Les modifications peuvent être mises en attente localement si l'API n'est pas joignable."
          >
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid gap-4 md:grid-cols-2">
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="PRD-IT-001"
                  value={form.sku}
                  onChange={(event) => setForm({ ...form, sku: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Code produit"
                  value={form.productCode}
                  onChange={(event) => setForm({ ...form, productCode: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Nom du produit"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Categorie"
                  value={form.categoryCode}
                  onChange={(event) => setForm({ ...form, categoryCode: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Type de produit"
                  value={form.productTypeCode}
                  onChange={(event) => setForm({ ...form, productTypeCode: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Unite de mesure"
                  value={form.unitOfMeasure}
                  onChange={(event) => setForm({ ...form, unitOfMeasure: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Famille WHO"
                  value={form.whoFamily}
                  onChange={(event) => setForm({ ...form, whoFamily: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="CLIC"
                  value={form.clic}
                  onChange={(event) => setForm({ ...form, clic: event.target.value })}
                />
                <select
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  value={form.manufacturerId}
                  onChange={(event) => setForm({ ...form, manufacturerId: event.target.value })}
                >
                  <option value="">Fabricant</option>
                  {manufacturers.map((manufacturer) => (
                    <option key={manufacturer.id} value={manufacturer.id}>
                      {manufacturer.name}
                    </option>
                  ))}
                </select>
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Qualite"
                  value={form.qualityCategory}
                  onChange={(event) => setForm({ ...form, qualityCategory: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Dosage"
                  value={form.dosage}
                  onChange={(event) => setForm({ ...form, dosage: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Forme pharmaceutique"
                  value={form.pharmaceuticalForm}
                  onChange={(event) => setForm({ ...form, pharmaceuticalForm: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  type="number"
                  min="0"
                  placeholder="Prix unitaire"
                  value={form.unitPrice}
                  onChange={(event) => setForm({ ...form, unitPrice: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Barcode"
                  value={form.barcode}
                  onChange={(event) => setForm({ ...form, barcode: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="GTIN"
                  value={form.gtin}
                  onChange={(event) => setForm({ ...form, gtin: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2"
                  type="number"
                  min="0"
                  placeholder="Seuil d'alerte"
                  value={form.reorderLevel}
                  onChange={(event) => setForm({ ...form, reorderLevel: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  type="number"
                  min="0"
                  placeholder="Stock minimum"
                  value={form.minStockLevel}
                  onChange={(event) => setForm({ ...form, minStockLevel: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  type="number"
                  min="0"
                  placeholder="Stock maximum"
                  value={form.maxStockLevel}
                  onChange={(event) => setForm({ ...form, maxStockLevel: event.target.value })}
                />
              </div>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.batchTracking}
                    onChange={(event) => setForm({ ...form, batchTracking: event.target.checked })}
                  />
                  Suivi de lot
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.expiryTracking}
                    onChange={(event) => setForm({ ...form, expiryTracking: event.target.checked })}
                  />
                  Suivi de date de péremption
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.coldChainRequired}
                    onChange={(event) => setForm({ ...form, coldChainRequired: event.target.checked })}
                  />
                  Chaîne froide requise
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.narcoticControlled}
                    onChange={(event) => setForm({ ...form, narcoticControlled: event.target.checked })}
                  />
                  Contrôle narcotique
                </label>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Canaux (ex: centres, EM, FS, ASC, MSLADIES)"
                  value={form.channels}
                  onChange={(event) => setForm({ ...form, channels: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Services (ex: injectable, implant, DIU, labo)"
                  value={form.serviceCapabilities}
                  onChange={(event) => setForm({ ...form, serviceCapabilities: event.target.value })}
                />
              </div>
              <textarea
                className="min-h-20 w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder='Metadata produit JSON, ex: {"route":"IM"}'
                value={form.metadata}
                onChange={(event) => setForm({ ...form, metadata: event.target.value })}
              />
              <textarea
                className="min-h-28 w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Description"
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
              <button
                type="submit"
                className="rounded-full bg-ink px-5 py-3 text-white disabled:opacity-60"
                disabled={createProduct.isPending || updateProduct.isPending || deleteProduct.isPending}
              >
                {createProduct.isPending || updateProduct.isPending
                  ? "Enregistrement..."
                  : "Mettre a jour le produit"}
              </button>
              <button
                type="button"
                className="ml-3 rounded-full border border-slate-200 px-5 py-3 text-slate-700"
                onClick={resetForm}
              >
                Annuler
              </button>
            </form>
          </FormCard>
        ) : canCreate ? (
          <Panel className="p-8">
            <h2 className="font-display text-2xl font-semibold text-ink">Ajouter des produits</h2>
            <p className="mt-2 text-sm text-slate-500">
              Créez un produit unique ou un lot de produits structurés avec les nouveaux champs MSI.
            </p>
            <button
              type="button"
              className="mt-6 rounded-full bg-ink px-6 py-3 text-white"
              onClick={() => setIsAddModalOpen(true)}
            >
              Ouvrir le formulaire de produit
            </button>
          </Panel>
        ) : (
          <AccessNotice message="Votre role permet la consultation des produits, mais pas leur creation ou leur modification." />
        )}
      </div>

      <ProductFormModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleCreateProducts}
        isSubmitting={createProduct.isPending}
        manufacturers={manufacturers}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteProduct)}
        title={pendingDeleteProduct ? `Supprimer ${pendingDeleteProduct.sku}` : ""}
        description={
          pendingDeleteProduct
            ? `Cette action retire le produit ${pendingDeleteProduct.name} du catalogue visible dans l'application.`
            : ""
        }
        confirmLabel="Confirmer la suppression"
        onConfirm={() => handleDelete(pendingDeleteProduct)}
        onCancel={() => setPendingDeleteProduct(null)}
        isPending={deleteProduct.isPending}
      />
    </AppLayout>
  );
}
