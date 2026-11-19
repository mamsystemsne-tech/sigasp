import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { FormCard } from "../components/FormCard";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { StatCard } from "../components/StatCard";
import { http } from "../services/httpClient";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import { pushNotification } from "../store/notificationStore";

const emptyItemRow = {
  productId: "",
  quantity: "1",
  unitPrice: "0",
  notes: ""
};

const initialForm = {
  purchaseRequestId: "",
  supplierId: "",
  leadTime: "5",
  deliveryDate: "",
  notes: "",
  items: [{ ...emptyItemRow }]
};

const statusLabels = {
  DRAFT: "Brouillon",
  SUBMITTED: "Soumise",
  AWARDED: "Attribuee",
  DECLINED: "Rejetee"
};

function formatCurrency(value) {
  return `${Number(value || 0).toLocaleString("fr-FR")} EUR`;
}

function buildPayload(form) {
  const items = form.items
    .map((item) => ({
      productId: Number(item.productId),
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      notes: item.notes?.trim() || null
    }))
    .filter((item) => Number.isFinite(item.productId) && item.productId > 0 && item.quantity > 0);

  return {
    purchaseRequestId: Number(form.purchaseRequestId),
    supplierId: Number(form.supplierId),
    leadTime: Number(form.leadTime),
    deliveryDate: form.deliveryDate || null,
    notes: form.notes?.trim() || null,
    items
  };
}

export function QuoteAnalysisPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [filters, setFilters] = useState({ status: "", search: "" });
  const [form, setForm] = useState(initialForm);
  const [editQuoteId, setEditQuoteId] = useState(null);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  const canRead = hasPermission(user?.role, "quotes:read");
  const canCreate = hasPermission(user?.role, "quotes:create");
  const canUpdate = hasPermission(user?.role, "quotes:update");
  const canAward = hasPermission(user?.role, "quotes:award");
  const canDelete = hasPermission(user?.role, "quotes:delete");

  const { data: response, isLoading } = useQuery({
    queryKey: ["quotes", filters],
    queryFn: async () => {
      const params = {
        limit: 50,
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.search ? { search: filters.search } : {})
      };

      return await http.get("/quotes", { params });
    },
    enabled: canRead
  });

  const { data: purchaseRequestsResponse = { data: [] } } = useQuery({
    queryKey: ["purchase-requests-quote-picker"],
    queryFn: async () => await http.get("/purchase-requests", { params: { limit: 100 } }),
    enabled: canRead || canCreate || canUpdate
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers-quote-picker"],
    queryFn: async () => await http.get("/suppliers"),
    enabled: canRead || canCreate || canUpdate
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products-quote-picker"],
    queryFn: async () => await http.get("/products"),
    enabled: canRead || canCreate || canUpdate
  });

  const quotes = response?.data || [];

  const stats = useMemo(
    () => ({
      total: response?.pagination?.total ?? quotes.length,
      submitted: quotes.filter((quote) => quote.status === "SUBMITTED").length,
      awarded: quotes.filter((quote) => quote.status === "AWARDED").length,
      totalValue: quotes.reduce((sum, quote) => sum + Number(quote.total_price || 0), 0)
    }),
    [quotes, response?.pagination?.total]
  );

  const createQuote = useMutation({
    mutationFn: async (payload) => await http.post("/quotes", payload),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Analyse des offres", message: "Offre creee avec succes." });
      resetForm();
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Analyse des offres", message: error.message })
  });

  const updateQuote = useMutation({
    mutationFn: async ({ id, payload }) => await http.patch(`/quotes/${id}`, payload),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Analyse des offres", message: "Offre mise a jour avec succes." });
      resetForm();
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Analyse des offres", message: error.message })
  });

  const awardQuote = useMutation({
    mutationFn: async (id) => await http.post(`/quotes/${id}/award`),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Analyse des offres", message: "Offre attribuee et commande creee." });
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Analyse des offres", message: error.message })
  });

  const deleteQuote = useMutation({
    mutationFn: async (id) => await http.delete(`/quotes/${id}`),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Analyse des offres", message: "Offre supprimee." });
      setPendingDeleteId(null);
      queryClient.invalidateQueries({ queryKey: ["quotes"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Analyse des offres", message: error.message })
  });

  function resetForm() {
    setForm(initialForm);
    setEditQuoteId(null);
  }

  async function startEditing(quote) {
    try {
      const details = await http.get(`/quotes/${quote.id}`);

      setEditQuoteId(details.id);
      setForm({
        purchaseRequestId: String(details.purchase_request_id || ""),
        supplierId: String(details.supplier_id || ""),
        leadTime: String(details.lead_time || 5),
        deliveryDate: details.delivery_date ? String(details.delivery_date).slice(0, 10) : "",
        notes: details.notes || "",
        items: (details.items || []).map((item) => ({
          productId: String(item.product_id || ""),
          quantity: String(item.quantity || 1),
          unitPrice: String(item.unit_price || 0),
          notes: item.notes || ""
        }))
      });
    } catch (error) {
      pushNotification({ type: "error", title: "Analyse des offres", message: error.message });
    }
  }

  function updateItem(index, field, value) {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      )
    }));
  }

  function addItemRow() {
    setForm((current) => ({
      ...current,
      items: [...current.items, { ...emptyItemRow }]
    }));
  }

  function removeItemRow(index) {
    setForm((current) => ({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index)
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    const payload = buildPayload(form);
    if (!payload.purchaseRequestId || !payload.supplierId || payload.items.length === 0) {
      pushNotification({
        type: "error",
        title: "Analyse des offres",
        message: "Choisis une demande d'achat, un fournisseur et au moins une ligne d'offre."
      });
      return;
    }

    if (editQuoteId) {
      updateQuote.mutate({ id: editQuoteId, payload });
      return;
    }

    createQuote.mutate(payload);
  }

  if (!canRead) {
    return (
      <AppLayout title="Analyse des offres" description="Comparer, attribuer et suivre les offres fournisseurs.">
        <AccessNotice message="Votre role ne permet pas de consulter l'analyse des offres." />
      </AppLayout>
    );
  }

  const purchaseRequests = purchaseRequestsResponse?.data || [];
  const currentTotal = form.items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0);

  const columns = [
    { key: "reference", label: "Reference" },
    { key: "request_reference", label: "Demande", render: (row) => row.request_reference || row.request_title || "-" },
    { key: "supplier_name", label: "Fournisseur", render: (row) => row.supplier_name || row.supplier_id || "-" },
    { key: "total_price", label: "Total", render: (row) => formatCurrency(row.total_price) },
    { key: "lead_time", label: "Delai (jours)", render: (row) => row.lead_time || "-" },
    { key: "status", label: "Etat", render: (row) => statusLabels[row.status] || row.status },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex flex-wrap gap-2">
          {row.status === "SUBMITTED" && canAward ? (
            <button
              type="button"
              className="rounded-full border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700"
              onClick={() => awardQuote.mutate(row.id)}
              disabled={awardQuote.isPending}
            >
              Attribuer
            </button>
          ) : null}
          {row.status !== "AWARDED" && canUpdate ? (
            <button
              type="button"
              className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
              onClick={() => startEditing(row)}
            >
              Modifier
            </button>
          ) : null}
          {row.status !== "AWARDED" && canDelete ? (
            <button
              type="button"
              className="rounded-full border border-red-200 px-3 py-1 text-xs font-medium text-red-700"
              onClick={() => setPendingDeleteId(row.id)}
            >
              Supprimer
            </button>
          ) : null}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <AppLayout title="Analyse des offres" description="Comparer les offres fournisseurs, attribuer un gagnant et lancer la commande associee.">

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Offres" value={stats.total} accent="bg-ocean" />
        <StatCard label="Soumises" value={stats.submitted} accent="bg-gold" />
        <StatCard label="Attribuees" value={stats.awarded} accent="bg-emerald-500" />
        <StatCard label="Valeur total" value={formatCurrency(stats.totalValue)} accent="bg-ink" />
      </div>

      <Panel className="p-5">
        <div className="grid gap-3 md:grid-cols-2">
          <input
            className="rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Recherche reference, fournisseur, demande"
            value={filters.search}
            onChange={(event) => setFilters({ ...filters, search: event.target.value })}
          />
          <select
            className="rounded-2xl border border-slate-200 px-4 py-3"
            value={filters.status}
            onChange={(event) => setFilters({ ...filters, status: event.target.value })}
          >
            <option value="">Tous les etats</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        {isLoading ? <Panel className="p-8">Chargement des offres...</Panel> : <DataTable columns={columns} rows={quotes} />}

        {canCreate || canUpdate ? (
          <FormCard title={editQuoteId ? "Modifier l'offre" : "Nouvelle offre"} description="Saisie une offre fournisseur puis attribue-la pour lancer la commande correspondante.">
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid gap-4 md:grid-cols-2">
                <select
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  value={form.purchaseRequestId}
                  onChange={(event) => setForm({ ...form, purchaseRequestId: event.target.value })}
                >
                  <option value="">Selectionner une demande</option>
                  {purchaseRequests.map((request) => (
                    <option key={request.id} value={request.id}>{request.reference || request.title}</option>
                  ))}
                </select>
                <select
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  value={form.supplierId}
                  onChange={(event) => setForm({ ...form, supplierId: event.target.value })}
                >
                  <option value="">Selectionner un fournisseur</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  type="number"
                  min="1"
                  value={form.leadTime}
                  onChange={(event) => setForm({ ...form, leadTime: event.target.value })}
                  placeholder="Delai de livraison (jours)"
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  type="date"
                  value={form.deliveryDate}
                  onChange={(event) => setForm({ ...form, deliveryDate: event.target.value })}
                />
              </div>

              <textarea
                className="min-h-24 w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Notes internes"
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
              />

              <div className="space-y-3">
                {form.items.map((item, index) => (
                  <div key={`${item.productId}-${index}`} className="grid gap-3 rounded-2xl border border-slate-200 p-3 md:grid-cols-[1.2fr_0.8fr_0.8fr_auto]">
                    <select
                      className="rounded-2xl border border-slate-200 px-4 py-3"
                      value={item.productId}
                      onChange={(event) => updateItem(index, "productId", event.target.value)}
                    >
                      <option value="">Selectionner un produit</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>{product.name || product.sku}</option>
                      ))}
                    </select>
                    <input
                      className="rounded-2xl border border-slate-200 px-4 py-3"
                      type="number"
                      min="1"
                      step="1"
                      value={item.quantity}
                      onChange={(event) => updateItem(index, "quantity", event.target.value)}
                    />
                    <input
                      className="rounded-2xl border border-slate-200 px-4 py-3"
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(event) => updateItem(index, "unitPrice", event.target.value)}
                    />
                    <button
                      type="button"
                      className="rounded-full border border-red-200 px-3 py-2 text-sm font-medium text-red-700"
                      onClick={() => removeItemRow(index)}
                      disabled={form.items.length === 1}
                    >
                      Retirer
                    </button>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                    onClick={addItemRow}
                  >
                    Ajouter une ligne
                  </button>
                  <p className="text-sm text-slate-500">Total preview : {formatCurrency(currentTotal)}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white"
                  disabled={createQuote.isPending || updateQuote.isPending}
                >
                  {editQuoteId ? "Mettre a jour" : "Creer l'offre"}
                </button>
                {editQuoteId ? (
                  <button
                    type="button"
                    className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700"
                    onClick={resetForm}
                  >
                    Annuler
                  </button>
                ) : null}
              </div>
            </form>
          </FormCard>
        ) : null}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteId)}
        title="Supprimer l'offre"
        description="Cette action supprimera l'offre selectionnee si elle n'a pas encore ete attribuee."
        confirmLabel="Supprimer"
        onConfirm={() => deleteQuote.mutate(pendingDeleteId)}
        onCancel={() => setPendingDeleteId(null)}
        isPending={deleteQuote.isPending}
      />
      </AppLayout>
    </div>
  );
}
